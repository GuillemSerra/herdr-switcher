import { existsSync, readFileSync } from "node:fs";

// With gpui-kit.d.ts, an element method that the file does not list throws. Without it (CI has no Herdr app), the method check is off.
const TYPES = new URL("./gpui-kit.d.ts", import.meta.url);
export const METHOD_CHECK = existsSync(TYPES);
if (!METHOD_CHECK) console.log("host-stub.mjs: gpui-kit.d.ts is missing, so the element method check is off. Run `herdr-app check` on this folder to write it.");
const METHODS = METHOD_CHECK ? new Set(Array.from(readFileSync(TYPES, "utf8").matchAll(/^\s+(\w+)<Self extends [^>]+>\(this: Self/gm), (m) => m[1])) : null;

function el(kind, arg) {
  const node = { kind, arg, props: {}, children: [] };
  const proxy = new Proxy(node, {
    get(target, prop) {
      if (prop === "__node") return target;
      if (prop === "then") return undefined;
      if (METHODS && !METHODS.has(prop)) throw new TypeError(`${kind}().${String(prop)} is not an element method in gpui-kit.d.ts`);
      if (prop === "when") return (cond, fn) => (cond ? fn(proxy) : proxy);
      if (prop === "map") return (fn) => fn(proxy);
      if (prop === "child") return (c) => (target.children.push(c?.__node ?? c), proxy);
      if (prop === "children") return (cs) => (target.children.push(...cs.map((c) => c?.__node ?? c)), proxy);
      return (...args) => ((target.props[prop] = args), proxy);
    },
  });
  return proxy;
}

export class View {}
export const div = () => el("div");
export const svg = (path) => el("svg", path);
export const v_flex = () => el("v_flex");
export const h_flex = () => el("h_flex");
export const Input = { new: () => el("div") };
export const InputState = { new: () => ({ on() {}, value: () => "", set_value() {}, focus() {} }) };
export const ScrollHandle = { new: () => ({ scroll_to_item() {} }) };

const host = () => globalThis.HERDR;
export const agents = () => host().agents;
export const terminals = () => host().terminals;
export const spaces = () => host().spaces;
export const theme = () => host().theme;
export const props = () => ({});
export const run = () => {};
export const closeOverlay = () => {};
export const checking = () => true;
export const nextCommand = () => new Promise(() => {});
export const appHome = () => "/home";
export const readTextFile = async () => {
  const text = host().settings;
  if (text == null) throw new Error("no such file");
  return text;
};
export const watchFolder = () => new Promise(() => {});
