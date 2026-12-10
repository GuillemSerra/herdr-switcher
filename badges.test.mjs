import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseBadges, badgeFor, badgeMap, badgeTip, badgeColor, iconPath, DEFAULT_LABEL, SETTINGS } from "./badges.js";

const example = readFileSync(new URL("./badges.fixture.json", import.meta.url), "utf8");

test("the settings file is in the agent-badges mod folder", () => {
  assert.equal(SETTINGS, "mods/agent-badges/settings.json");
});

test("a named value gets its badge, with the icon of the agent-badges mod", () => {
  const config = parseBadges(example);
  assert.deepEqual(badgeFor(config, { "agent.status": "build" }), {
    text: "build",
    icon: "mods/agent-badges/icons/git-branch.svg",
    color: "working",
    hint: "The agent writes the change.",
  });
});

test("the states keep the order of the file", () => {
  assert.deepEqual([...parseBadges(example).states.keys()], ["plan", "build", "blocked", "review", "done"]);
});

test("a value that the settings do not name gets a plain badge with the raw value", () => {
  assert.deepEqual(badgeFor(parseBadges(example), { "agent.status": "paused" }), { text: "paused", icon: null, color: "muted", hint: "" });
});

test("no label, an empty value, or a value that is not text gets no badge", () => {
  const config = parseBadges(example);
  assert.equal(badgeFor(config, {}), null);
  assert.equal(badgeFor(config, undefined), null);
  assert.equal(badgeFor(config, { "agent.status": "" }), null);
  assert.equal(badgeFor(config, { "agent.status": 3 }), null);
  assert.equal(badgeFor(config, { "other.key": "build" }), null);
});

test("no settings gets no badge", () => {
  assert.equal(badgeFor(null, { "agent.status": "build" }), null);
});

test("text that is not a JSON object gives no settings", () => {
  for (const source of ["", "{", "[]", "null", "3", '"x"']) assert.equal(parseBadges(source), null, source);
});

test("a missing or empty label falls back to the default label", () => {
  assert.equal(parseBadges("{}").label, DEFAULT_LABEL);
  assert.equal(parseBadges('{"label": "  "}').label, "agent.status");
  assert.equal(parseBadges('{"label": " my.key "}').label, "my.key");
});

test("a state fills its missing fields, and an entry that is not an object is skipped", () => {
  const config = parseBadges('{"states": {"a": {}, "b": "x", "c": null, "d": {"text": " ", "color": 5}}}');
  assert.deepEqual([...config.states.keys()], ["a", "d"]);
  assert.deepEqual(config.states.get("a"), { text: "a", icon: null, color: "muted", hint: "" });
  assert.deepEqual(config.states.get("d"), { text: "d", icon: null, color: "muted", hint: "" });
});

test("states that are not an object give no states", () => {
  assert.equal(parseBadges('{"states": ["a"]}').states.size, 0);
});

test("an icon with a slash is a path under the Herdr home", () => {
  assert.equal(iconPath("mods/workspace-chrome/clock.svg"), "mods/workspace-chrome/clock.svg");
  assert.equal(iconPath("hand"), "mods/agent-badges/icons/hand.svg");
  assert.equal(iconPath(""), null);
  assert.equal(iconPath(undefined), null);
});

test("badgeMap maps each terminal with a badge to its badge", () => {
  const map = badgeMap(parseBadges(example), [
    { address: "t1", labels: { "agent.status": "review" } },
    { address: "t2", labels: {} },
    { address: "t3" },
    { address: "vps/t4", labels: { "agent.status": "odd" } },
  ]);
  assert.deepEqual([...map.keys()], ["t1", "vps/t4"]);
  assert.equal(map.get("t1").text, "review");
  assert.equal(map.get("vps/t4").text, "odd");
});

test("the tooltip joins the text and the hint", () => {
  const config = parseBadges(example);
  assert.equal(badgeTip(config.states.get("blocked")), "blocked: The agent needs you: a yes, a login, or a decision.");
  assert.equal(badgeTip({ text: "odd", hint: "" }), "odd");
});

test("a badge color is the #rrggbb value of its theme name", () => {
  assert.equal(badgeColor({ working: "#f1fa8c", dim: "#6272a4" }, "working"), "#f1fa8c");
});

test("a theme value with alpha, or a name the theme does not have, draws in dim", () => {
  const theme = { selected: "#ffffff17", border: "#ffffff18", short: "#fff", dim: "#6272a4" };
  for (const name of ["selected", "border", "short", "nope", undefined]) assert.equal(badgeColor(theme, name), "#6272a4");
});

test("with no usable dim, a badge color is a neutral grey", () => {
  assert.equal(badgeColor({ dim: "#ffffff40" }, "nope"), "#808080");
  assert.equal(badgeColor(undefined, "muted"), "#808080");
});
