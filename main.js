import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input, ScrollHandle } from "gpui-base";
import { agents, spaces, terminals, run, theme, props, closeOverlay, checking, nextCommand, appHome, readTextFile, watchFolder } from "herdr";
import { rank } from "./match.js";
import { parseBadges, badgeFor, badgeTip, badgeColor, SETTINGS, FOLDER } from "./badges.js";

const ROW_H = 32;
const MAX_ROWS = 10;
const KEYS = { up: "up", "ctrl-p": "up", down: "down", "ctrl-n": "down", escape: "close" };
const RECENT = 30;
// The last settings that a view loaded. A new view starts with them, so its first render shows the badges.
let loaded = null;
function recent() {
  return JSON.parse(localStorage.getItem("recent") ?? "[]");
}

function remember(key) {
  localStorage.setItem("recent", JSON.stringify([key, ...recent().filter((k) => k !== key)].slice(0, RECENT)));
}

// A session title starts with the agent's status glyphs (a spinner, ✳): drop them so they do not count for the match.
const clean = (s) => (s ?? "").replace(/^[^\p{L}\p{N}]+/u, "").trim();

function rowsNow(config) {
  const terms = new Map(terminals().map((x) => [x.address, x]));
  const byTab = new Map();
  for (const a of agents()) byTab.set(a.tab, [...(byTab.get(a.tab) ?? []), a]);
  const rows = [];
  for (const space of spaces()) {
    for (const tab of space.tabs) {
      const here = space.active && tab.active;
      const mine = byTab.get(tab.id) ?? [];
      if (!mine.length) {
        rows.push({ key: `t:${tab.id}`, text: `${space.name} ${tab.name}`, split: space.name.length, status: tab.status, badge: null, born: null, here, go: ["tab.select", { id: tab.id }] });
      }
      for (const a of mine) {
        const term = terms.get(a.address);
        // A tab that nobody named is called by its position ("2"), so the session title names the row.
        const label = tab.named ? tab.name : clean(a.title) || tab.name;
        rows.push({
          key: `a:${a.address}`,
          text: `${space.name} ${label}${a.pane_name ? ` ${a.pane_name}` : ""}`,
          split: space.name.length,
          status: a.status,
          badge: badgeFor(config, term?.labels),
          born: term?.created_ms ?? null,
          here,
          focused: a.focused,
          go: ["agent.focus", { terminal: a.address }],
        });
      }
    }
  }
  return rows;
}

function age(ms) {
  const m = Math.floor(ms / 60000);
  if (m < 1) return "<1m";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}

function runs(row, at) {
  const hit = new Set(at);
  const out = [];
  for (let i = 0; i < row.text.length; i++) {
    const kind = hit.has(i) ? "hit" : i < row.split ? "space" : "tab";
    const last = out[out.length - 1];
    if (last?.kind === kind) last.text += row.text[i];
    else out.push({ kind, text: row.text[i] });
  }
  return out;
}

export default class Switcher extends View {
  init(_props, cx) {
    this.query = "";
    this.sel = null;
    this.scroll = ScrollHandle.new();
    this.badges = loaded;
    const rows = rowsNow(this.badges);
    this.here = (rows.find((r) => r.here && r.focused) ?? rows.find((r) => r.here))?.key;
    this.recent = recent();
    this.handle = cx.focus_handle();
    this.input = InputState.new({ placeholder: "Switch to an agent, tab or space…" });
    this.input.on("change", (_e, cx) => {
      this.query = this.input.value();
      this.sel = null;
      this.reveal();
      cx.notify();
    });
    this.input.on("submit", (_e, cx) => this.act("go", cx));
    this.input.focus();
    cx.timer.after(600, () => this.input.focus());
    this.reveal();
    cx.spawn(async (cx) => {
      for (;;) {
        try {
          loaded = parseBadges(await readTextFile(`${appHome()}/${SETTINGS}`));
        } catch {
          loaded = null;
        }
        this.badges = loaded;
        cx.notify();
        if (checking()) return;
        try {
          await watchFolder(`${appHome()}/${FOLDER}`);
        } catch {
          await cx.sleep(10000);
        }
      }
    });
    if (checking()) return;
    if (this.here) remember(this.here);
    cx.spawn(async (cx) => {
      for (;;) this.act(await nextCommand(), cx);
    });
  }

  shown() {
    const ranked = rank(rowsNow(this.badges), this.query);
    const at = new Map(ranked.map((m, i) => [m.row.key, i]));
    const back = this.recent.find((k) => k !== this.here && at.has(k));
    const selected = at.get(this.sel) ?? (this.query ? 0 : (at.get(back) ?? at.get(this.here) ?? 0));
    return { ranked, selected };
  }

  reveal() {
    this.scroll.scroll_to_item(this.shown().selected);
  }

  act(word, cx) {
    if (word === "up" || word === "down") {
      const { ranked, selected } = this.shown();
      if (!ranked.length) return;
      this.sel = ranked[(selected + (word === "down" ? 1 : ranked.length - 1)) % ranked.length].row.key;
      this.reveal();
    } else if (word === "go") {
      const { ranked, selected } = this.shown();
      if (!ranked[selected]) return;
      remember(ranked[selected].row.key);
      closeOverlay(props().overlay);
      run(...ranked[selected].row.go);
      return;
    } else if (word === "close") {
      closeOverlay(props().overlay);
      return;
    } else if (word.startsWith("query:")) {
      this.query = word.slice("query:".length);
      this.input.set_value(this.query);
      this.sel = null;
      this.reveal();
    } else return;
    cx.notify();
  }

  glyph(t, st) {
    if (st === "working") return svg("mods/workspace-chrome/spinner.svg").size(12).flex_none().text_color(t.working).spin(900);
    return div().w(12).flex_none().text_color(t[st] ?? t.dim).child(st === "idle" ? "○" : st ? "●" : "·");
  }

  badge(t, b, id) {
    const color = badgeColor(t, b.color);
    const icon = Boolean(b.icon);
    return h_flex().id(id).flex_none().h(18).px(6).gap(3).rounded(5).bg(color + "26").items_center()
      .tooltip(badgeTip(b))
      .when(icon, (el) => el.child(svg(b.icon).size(11).flex_none().text_color(color)))
      .child(div().text_size(10.5).font_semibold().text_color(color).child(b.text));
  }

  line(t, m, on) {
    const { row, at } = m;
    const color = { hit: t.accent, space: t.foreground, tab: t.muted };
    return h_flex()
      .id(`sw-${row.key}`)
      .mx(4)
      .px(10)
      .h(ROW_H)
      .flex_none()
      .rounded(7)
      .gap(10)
      .items_center()
      .cursor_pointer()
      .when(on, (el) => el.bg(t.hover))
      .hover((s) => s.bg(t.hover))
      .on_click((_e, cx) => {
        this.sel = row.key;
        this.act("go", cx);
      })
      .child(this.glyph(t, row.status))
      .child(
        h_flex()
          .flex_1()
          .min_w(0)
          .overflow_hidden()
          .whitespace_nowrap()
          .when(row.here, (el) => el.font_semibold())
          .children(runs(row, at).map((r) => div().text_color(color[r.kind]).child(r.text))),
      )
      .when(row.badge, (el) => el.child(this.badge(t, row.badge, `sw-badge-${row.key}`)))
      .when(row.born != null, (el) => el.child(div().flex_none().text_size(11).text_color(t.dim).child(age(Date.now() - row.born))));
  }

  render() {
    const t = theme();
    const { ranked, selected } = this.shown();

    return v_flex()
      .id("switcher")
      .track_focus(this.handle)
      .w_full()
      .min_h(0)
      .p(14)
      .gap(10)
      .bg(t.popover)
      .text_size(13)
      .on_key_down((e, cx) => {
        const word = KEYS[e.keystroke];
        if (!word) return;
        this.act(word, cx);
        cx.stop_propagation();
      })
      .child(
        h_flex().h(36).flex_none().px(10).gap(8).items_center().rounded(9).border_1().border_color(t.accent).bg(t.background)
          .child(svg("mods/workspace-chrome/search.svg").size(15).flex_none().text_color(t.dim))
          .child(Input.new(this.input).flex_1().h_full().text_size(12.8).text_color(t.foreground))
          .child(div().id("sw-esc").flex_none().px(6).py(2).rounded(5).text_size(11).text_color(t.dim).cursor_pointer().hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click((_e, cx) => this.act("close", cx)).child("esc")),
      )
      .child(
        ranked.length
          ? v_flex().id("sw-list").track_scroll(this.scroll).overflow_y_scroll().max_h(ROW_H * MAX_ROWS).min_h(0).children(ranked.map((m, i) => this.line(t, m, i === selected)))
          : h_flex().px(10).h(ROW_H).items_center().text_color(t.dim).child("Nothing matches"),
      );
  }
}
