import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";

const stub = new URL("./host-stub.mjs", import.meta.url).href;
registerHooks({
  resolve: (specifier, context, next) =>
    ["gpui-kit", "gpui-base", "herdr"].includes(specifier) ? { url: stub, shortCircuit: true } : next(specifier, context),
});
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { default: Switcher } = await import("./main.js");

const theme = { foreground: "#e6edf3", muted: "#8c9bab", dim: "#5b667e", accent: "#9f8fef", hover: "#2a3350", popover: "#0b1020", background: "#0b1020", working: "#e5c07b", done: "#76a8ff", ansi2: "#a6bd91", blocked: "#f0705f" };
const settings = readFileSync(new URL("./badges.fixture.json", import.meta.url), "utf8");
const LABEL = JSON.parse(settings).label;

function terminal(address, value) {
  return { address, labels: value ? { [LABEL]: value } : {}, created_ms: Date.now() - 5 * 60000 };
}

function open(text, colors = theme) {
  const values = { a1: "build", a2: "unknown-state", a3: null };
  globalThis.HERDR = {
    theme: colors,
    settings: text,
    agents: Object.keys(values).map((address, i) => ({ address, tab: `tab${i}`, status: "idle", focused: i === 0 })),
    terminals: Object.entries(values).map(([address, value]) => terminal(address, value)),
    spaces: [{
      name: "shop-api",
      active: true,
      tabs: [...Object.keys(values).map((_, i) => ({ id: `tab${i}`, name: `SHOP-14${i}`, active: i === 0, status: "idle" })), { id: "plain", name: "scratch", active: false, status: "idle" }],
    }],
  };
  const pending = [];
  const view = new Switcher();
  view.init({}, { focus_handle: () => ({}), timer: { after() {} }, spawn: (fn) => pending.push(fn({ notify() {}, sleep: async () => {} })) });
  return { view, loaded: Promise.all(pending) };
}

async function render(text, colors) {
  const { view, loaded } = open(text, colors);
  await loaded;
  return view.render({ notify() {} }).__node;
}

const texts = (node) => (typeof node === "string" ? [node] : (node?.children ?? []).flatMap(texts));
const firstSvg = (node) => (node?.kind === "svg" ? node : (node?.children ?? []).map(firstSvg).find(Boolean));

function badges(node, found = new Map()) {
  const id = node?.props?.id?.[0];
  if (typeof id === "string" && id.startsWith("sw-badge-")) {
    const icon = firstSvg(node);
    found.set(id.slice("sw-badge-".length), {
      icon: icon?.arg ?? null,
      color: icon?.props.text_color[0] ?? node.children[0].props.text_color[0],
      text: texts(node).join(""),
      tooltip: node.props.tooltip[0],
    });
  }
  for (const child of node?.children ?? []) badges(child, found);
  return found;
}

test("a row with a named label value shows its badge: icon, color, text and tooltip", async () => {
  const shown = badges(await render(settings));
  assert.deepEqual(shown.get("a:a1"), {
    icon: "mods/agent-badges/icons/git-branch.svg",
    color: theme.working,
    text: "build",
    tooltip: "build: The agent writes the change.",
  });
});

test("a label value that the settings do not name shows a plain badge", async () => {
  const shown = badges(await render(settings));
  assert.deepEqual(shown.get("a:a2"), { icon: null, color: theme.muted, text: "unknown-state", tooltip: "unknown-state" });
});

test("a row with no label and a tab row show no badge", async () => {
  const shown = badges(await render(settings));
  assert.deepEqual([...shown.keys()].sort(), ["a:a1", "a:a2"]);
});

test("without the agent-badges settings no row shows a badge", async () => {
  assert.equal(badges(await render(null)).size, 0);
  assert.equal(badges(await render("not json")).size, 0);
});

test("a color of the theme with alpha gives a badge in dim, not a crash", async () => {
  const text = JSON.stringify({ label: LABEL, states: { build: { color: "border", icon: "git-branch" } } });
  const shown = badges(await render(text, { ...theme, border: "#ffffff18" }));
  assert.equal(shown.get("a:a1").color, theme.dim);
});

test("an agent in a tab that nobody named shows its session title; a named tab keeps its name", async () => {
  const { view, loaded } = open(settings);
  await loaded;
  const [unnamed, named] = HERDR.spaces[0].tabs;
  Object.assign(unnamed, { name: "1", named: false });
  Object.assign(named, { name: "SHOP-141", named: true });
  HERDR.agents[0].title = "✳ Refund webhook";
  HERDR.agents[1].title = "Ignored title";
  const shown = texts(view.render({ notify() {} }).__node).join("|");
  assert.match(shown, /shop-api\| Refund webhook/);
  assert.match(shown, /shop-api\| SHOP-141/);
  assert.doesNotMatch(shown, /Ignored title|✳/);
});

test("an agent in a tab that nobody named and with no title shows the tab's position", async () => {
  const { view, loaded } = open(settings);
  await loaded;
  Object.assign(HERDR.spaces[0].tabs[0], { name: "1", named: false });
  HERDR.agents[0].title = "";
  assert.match(texts(view.render({ notify() {} }).__node).join("|"), /shop-api\| 1(\||$)/);
});

test("a new view shows the badges in its first render", async () => {
  await render(settings);
  const { view, loaded } = open(settings);
  assert.equal(badges(view.render({ notify() {} }).__node).get("a:a1").text, "build");
  await loaded;
});
