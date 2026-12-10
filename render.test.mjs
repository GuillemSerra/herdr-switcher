import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";

const types = new URL("./gpui-kit.d.ts", import.meta.url);
if (!existsSync(types)) {
  console.log("render.test.mjs: gpui-kit.d.ts is missing, so the row render tests are skipped. Run `herdr-app check` on this folder to write it.");
}
const skip = existsSync(types) ? false : "gpui-kit.d.ts is missing";

let Switcher;
if (!skip) {
  const stub = new URL("./host-stub.mjs", import.meta.url).href;
  registerHooks({
    resolve: (specifier, context, next) =>
      ["gpui-kit", "gpui-base", "herdr"].includes(specifier) ? { url: stub, shortCircuit: true } : next(specifier, context),
  });
  globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  ({ default: Switcher } = await import("./main.js"));
}

const theme = { foreground: "#e6edf3", muted: "#8c9bab", dim: "#5b667e", accent: "#9f8fef", hover: "#2a3350", popover: "#0b1020", background: "#0b1020", working: "#e5c07b", done: "#76a8ff", ansi2: "#a6bd91", blocked: "#f0705f" };
const settings = readFileSync(new URL("./badges.fixture.json", import.meta.url), "utf8");
const LABEL = JSON.parse(settings).label;

function terminal(address, value) {
  return { address, labels: value ? { [LABEL]: value } : {}, created_ms: Date.now() - 5 * 60000 };
}

async function render(text) {
  const values = { a1: "doing", a2: "unknown-state", a3: null };
  globalThis.HERDR = {
    theme,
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
  await Promise.all(pending);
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

test("a row with a named label value shows its badge: icon, color, text and tooltip", { skip }, async () => {
  const shown = badges(await render(settings));
  assert.deepEqual(shown.get("a:a1"), {
    icon: "mods/agent-badges/icons/git-branch.svg",
    color: theme.working,
    text: "doing",
    tooltip: "doing: The lead builds the change.",
  });
});

test("a label value that the settings do not name shows a plain badge", { skip }, async () => {
  const shown = badges(await render(settings));
  assert.deepEqual(shown.get("a:a2"), { icon: null, color: theme.muted, text: "unknown-state", tooltip: "unknown-state" });
});

test("a row with no label and a tab row show no badge", { skip }, async () => {
  const shown = badges(await render(settings));
  assert.deepEqual([...shown.keys()].sort(), ["a:a1", "a:a2"]);
});

test("without the agent-badges settings no row shows a badge", { skip }, async () => {
  assert.equal(badges(await render(null)).size, 0);
  assert.equal(badges(await render("not json")).size, 0);
});
