// The agent badges contract, version 1: the reader.
// The agent-badges mod keeps the settings in mods/agent-badges/settings.json. A host mod (a sidebar,
// a switcher) reads that file and draws a badge for each terminal label value that it names.
// Herdr loads a module only from the folder of its own mod, so each host keeps a copy of this file.
// The source is badges.js in herdr-agent-badges: change it there, then copy it to each host.
// No Herdr imports, so `node --test` can load it.

export const FOLDER = "mods/agent-badges";
export const SETTINGS = `${FOLDER}/settings.json`;
export const DEFAULT_LABEL = "agent.status";
const PLAIN_COLOR = "muted";
const FALLBACK_COLOR = "dim";
const LAST_RESORT = "#808080";
// The fill appends 2 alpha digits, so a color must be #rrggbb. Some theme keys (border, hover, input, selected) hold #rrggbbaa.
const OPAQUE = /^#[0-9a-f]{6}$/i;

function text(value) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// A bare name is an icon of the agent-badges mod. A value with a slash is a path under the Herdr home.
export function iconPath(icon) {
  const name = text(icon);
  if (!name) return null;
  return name.includes("/") ? name : `${FOLDER}/icons/${name}.svg`;
}

// The settings, or null when the text is not a JSON object. The order of `states` is the order of the legend.
export function parseBadges(source) {
  let raw;
  try {
    raw = JSON.parse(source);
  } catch {
    return null;
  }
  if (!isObject(raw)) return null;
  const states = new Map();
  for (const [value, state] of Object.entries(isObject(raw.states) ? raw.states : {})) {
    if (!isObject(state)) continue;
    states.set(value, {
      text: text(state.text) ?? value,
      icon: iconPath(state.icon),
      color: text(state.color) ?? PLAIN_COLOR,
      hint: text(state.hint) ?? "",
    });
  }
  return { label: text(raw.label) ?? DEFAULT_LABEL, states };
}

// The badge of one terminal, or null: no settings, no label, or an empty value.
// A value that the settings do not name gets a plain badge with the value as its text.
export function badgeFor(config, labels) {
  const value = config ? labels?.[config.label] : undefined;
  if (typeof value !== "string" || !value) return null;
  return config.states.get(value) ?? { text: value, icon: null, color: PLAIN_COLOR, hint: "" };
}

// Terminal address -> badge, for each terminal with a badge.
export function badgeMap(config, terminals) {
  const map = new Map();
  for (const terminal of terminals) {
    const badge = badgeFor(config, terminal.labels);
    if (badge) map.set(terminal.address, badge);
  }
  return map;
}

// The text of the tooltip of a badge.
export function badgeTip(badge) {
  return badge.hint ? `${badge.text}: ${badge.hint}` : badge.text;
}

// The #rrggbb color of a badge in a theme. A name that the theme does not have, or whose value is not
// #rrggbb (it has alpha), falls back to dim. The host draws the fill as this color plus 2 alpha digits.
export function badgeColor(theme, name) {
  for (const value of [theme?.[name], theme?.[FALLBACK_COLOR]]) {
    if (typeof value === "string" && OPAQUE.test(value)) return value;
  }
  return LAST_RESORT;
}
