# Reference

This page has the details that the README leaves out.

## The list

- One row for each agent. A tab with no agent gets one row of its own.
- The rows follow the order of the spaces, then of the tabs in each space. With the sort "Grouped by space", this is the order of the sidebar, but the sidebar shows pinned agents first.
- With an empty query, the previous session is selected. With no previous session, the row of the tab you see is selected.
- With a query, the best match is selected. Rows with the same score keep that order.
- The space name is in the main text color. The tab name is muted. Matched letters use the accent color. The row you see is semibold.
- A row shows the status of the agent, the badge of its state, and the age of its terminal.
- <kbd>Enter</kbd> on an agent row runs `agent.focus`. <kbd>Enter</kbd> on a tab row runs `tab.select`.

## The previous session

The switcher keeps its recent rows in its own `localStorage`, at most 30. It records the session you see each time it opens, and the row you pick each time you switch. A switch with a click in the sidebar, while the switcher is closed, is not recorded.

## Badges

The badge comes from the agent badges contract. The mod reads `mods/agent-badges/settings.json` in the Herdr home folder, and it reads the file again after each change in `mods/agent-badges`. A row shows a badge when its terminal has the label that the settings name, and the value is not empty. A value that the settings do not name shows a plain badge with the raw value.

Without the agent-badges mod, rows show no badge. A missing folder does not stop the popup: the mod tries again every 10 seconds at most.

## Scripted words

An open switcher takes these words from `herdr-app do`:

```sh
herdr-app do switcher.query:142
herdr-app do switcher.down
herdr-app do switcher.up
herdr-app do switcher.go
herdr-app do switcher.close
```

The words reach only a switcher that is open. When none is open, `herdr-app do` exits 1. Open it first with `herdr-app do mod.open '{"name":"switcher"}'`. A second `mod.open` closes it. A word takes no flag arguments: put the text after the colon, as in `switcher.query:142`. An unknown word does nothing.

## Match rules

- Each word of the query is one token. A token matches when its letters appear in the text in the same order.
- Each matched letter gives 1. A letter right after a matched letter gives 5 more. A letter at the start of a word gives 3 more. Each skipped letter between the first and the last match takes away 0.5. The best start wins, and the scores of the tokens add up.
- A row must match every token.
