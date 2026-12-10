# Switcher

The switcher is a popup over the Herdr window. You type, the list narrows, and Enter shows the row you picked. This brief builds the mod again from an empty folder.

## What you see

- **Popup**: at the top of the window, 640 px wide, from `mod.json` `overlay`.
- **Search row**: a search icon, the input, and an `esc` chip that closes the popup. The icon is `mods/workspace-chrome/search.svg`, a file that Herdr ships.
- **List**: a scroll column of rows, 10 rows high at most. Each row is 32 px high.
- **Row**: the status glyph, the name, the badge, the age.
  - The glyph is the one of the shipped picker. A working agent shows a spinner (`mods/workspace-chrome/spinner.svg`).
  - The name is the space name, then the tab name, then the pane name when it has one. The space part uses `foreground`. The rest uses `muted`. Matched letters use `accent`. The row of the tab you see is semibold.
  - The badge is the one of the agent badges contract (below). A row with no badge shows none.
  - The age uses `dim`: `<1m`, `12m`, `3h`, `2d`.
- **Selected row and hover**: the `hover` color.
- **No match**: one `dim` line, "Nothing matches".

## How it behaves

- **One owner for each piece of state.** Herdr owns the live data. `rowsNow(config)` reads it at each render, and the view keeps no copy. `match.js` owns the rank. The view owns `query`, `sel` and `badges`. `sel` is the key of the selected row, or null. `localStorage` owns `recent`: the keys of the last 30 rows, the newest first.
- **Rows**: for each space, for each tab, one row for each agent of the tab. A tab with no agent gets one tab row. The key is `a:<address>` or `t:<tab id>`.
- **Rank**: `rank(rows, query)` returns the rows whose text matches, best first. Equal scores keep the row order. An empty query keeps all rows.
- **Score of a token**: each matched letter gives 1. A letter right after a matched letter gives 5 more. A letter at a word start gives 3 more. Each skipped letter between the first and the last match takes away 0.5. The best start wins. Token scores add up.
- **Selected row**: the row with the key `sel`. When there is none and the query is empty, the first row in `recent` that is not the current row, else the current row. With a query, the first row.
- **Current row**: at open, the focused agent of the shown tab, else the first row of the shown tab. Init adds it to `recent`, and go adds the row it shows.
- **Keys**: one table maps a whole chord (`e.keystroke`) to a word: up and ctrl-p to `up`, down and ctrl-n to `down`, escape to `close`.
- **One function for every action.** `act(word, cx)` handles `up`, `down`, `go`, `close` and `query:<text>`. The keys, the clicks and `nextCommand()` all call it. A scripted run takes the same path as a key press.
- **Go**: close the popup, then run `agent.focus` or `tab.select`.
- **Scroll**: the rows are direct children of the scroll column. The mod calls `scroll_to_item` once at open and after each move or query change. It does not call it at other renders. A status change of an agent renders again, and the list must stay where the person scrolled it.
- **Check**: `init()` starts the `nextCommand()` loop only when `checking()` is false.

## The badge

The mod reads the badges through the agent badges contract, version 1. It has its own copy of `badges.js`, because Herdr confines a module import to the mod folder. Copy `badges.js` from the herdr-agent-badges repo. Do not change it.

Load the settings in `init`, and again after each change in the folder:

```js
import { appHome, readTextFile, watchFolder, checking } from "herdr";
import { parseBadges, badgeFor, badgeTip, badgeColor, SETTINGS, FOLDER } from "./badges.js";

// The last settings that a view loaded. A new view starts with them, so its first render shows the badges.
let loaded = null;

// init(props, cx):
this.badges = loaded;
cx.spawn(async (cx) => {
  for (;;) {
    try { loaded = parseBadges(await readTextFile(`${appHome()}/${SETTINGS}`)); } catch { loaded = null; }
    this.badges = loaded;
    cx.notify();
    if (checking()) return;
    try { await watchFolder(`${appHome()}/${FOLDER}`); } catch { await cx.sleep(10000); }
  }
});
```

A settings edit must change the badge in the window with no reload. A missing folder must not spin the loop: one read each 10 seconds at most.

Each row takes `badgeFor(this.badges, terminal.labels)`. Draw it like this, so that each host looks the same:

```js
badge(t, b, id) {
  const color = badgeColor(t, b.color);
  return h_flex().id(id).flex_none().h(18).px(6).gap(3).rounded(5).bg(color + "26").items_center()
    .tooltip(badgeTip(b))
    .when(Boolean(b.icon), (el) => el.child(svg(b.icon).size(11).flex_none().text_color(color)))
    .child(div().text_size(10.5).font_semibold().text_color(color).child(b.text));
}
```

`badgeColor` gives a `#rrggbb` color, else `dim`: the fill adds 2 alpha digits, so a color with alpha must not reach it. The id is `sw-badge-<row key>`. Without the agent-badges mod, `this.badges` is null and no row shows a badge.

## Built from

- `mod.json`: `place: "none"`, the title and the overlay.
- `match.js`: `score` and `rank`. No Herdr imports. `match.test.mjs` tests them with `node --test`.
- `badges.js`: the reader of the contract, with `badges.test.mjs` and `badges.fixture.json`.
- `main.js`: `rowsNow()`, the `Switcher` view and `act()`.
- `host-stub.mjs` and `render.test.mjs`: a render test of the badge on a row. The stub reads `gpui-kit.d.ts` and rejects an element method that the file does not list. Without the file, only that method check is off, and the render tests still run.
- `install.sh`: copies `mod.json`, `main.js`, `match.js` and `badges.js` into the mod folder, after `herdr-app check` passes on a temp copy.

## Not in scope

- Spaces as rows. The space name is in the text of each row, so typing it filters to its rows.
- Terminal titles in the match text.
- A palette entry, or a list of recent rows on screen. The recent list only picks the row that an empty query selects.
