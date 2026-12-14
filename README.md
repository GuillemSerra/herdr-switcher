<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/banner-dark.svg">
    <img alt="switcher: jump to any agent, tab or space with Cmd-K" src="docs/brand/banner-light.svg" width="800" height="180">
  </picture>
</p>

<p align="center">
  <picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/media/hero.png"><img alt="A Herdr window. Cmd-K opens a popup at the top. The person types two words, the list narrows to one agent, and Enter shows that agent." src="docs/media/hero.gif" width="838"></picture>
</p>

<p align="center">A mod for <a href="https://herdr.dev">Herdr</a>, the native app for coding agents. <strong>Stop hunting through the sidebar.</strong> Press Cmd-K, type a few letters of a name, and press Enter. Herdr shows that agent. Press Cmd-K and Enter again to go back.</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#features">Features</a> ·
  <a href="#find-a-row">Find a row</a> ·
  <a href="#keys">Keys</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="docs/reference.md">Reference</a>
</p>

<p align="center">
  <a href="https://github.com/GuillemSerra/herdr-switcher/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/GuillemSerra/herdr-switcher/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="macOS" src="https://img.shields.io/badge/macOS-only-000000?logo=apple&logoColor=white">
  <a href="https://herdr.dev"><img alt="Herdr app mod" src="https://img.shields.io/badge/Herdr-app%20mod-1868DB"></a>
</p>

## Features

- **Fuzzy words in any order**: `lead 142` and `142 lead` find the same row. A word matches when its letters appear in the name in the same order.
- **Back with one chord**: with an empty query, Cmd-K Enter shows the session that you saw before.
- **Rows in space and tab order**: one row for each agent, and one row for a tab with no agent.
- **A badge on each row**, from the label of the terminal, when you install [herdr-agent-badges](https://github.com/GuillemSerra/herdr-agent-badges).
- **No settings**: the mod has no settings file, runs no program, and reaches no network. You add one key to `keys.json`.

## Install

You need macOS and the [Herdr](https://herdr.dev) app.

```sh
git clone https://github.com/GuillemSerra/herdr-switcher.git
cd herdr-switcher
```

Then give the install brief to your coding agent:

```text
Read INSTALL.md and install the mod.
```

The agent checks your Mac, copies the mod into Herdr, and checks the result. It asks you before it adds `cmd-k` to your `keys.json`.

<details>
<summary><b>What you need</b></summary>

| | Needed for | Without it |
|---|---|---|
| macOS | the Herdr app | no install |
| [The Herdr app](https://herdr.dev) | the popup | no install |
| [herdr-agent-badges](https://github.com/GuillemSerra/herdr-agent-badges) | the badge on each row | rows show no badge |

</details>

<details>
<summary><b>Install by hand</b></summary>

[INSTALL.md](INSTALL.md) is written for an agent, and you can follow it yourself. Run `./install.sh`. Then add `"cmd-k": "mod.open:switcher"` to the `"global"` block of `~/.config/herdr-app/keys.json`.

</details>

To update, pull this repo and run `./install.sh` again. To remove, delete `~/.config/herdr-app/mods/switcher`, and remove the `cmd-k` line from `keys.json`.

## Find a row

Press <kbd>⌘</kbd> <kbd>K</kbd> and type part of a name. The query matches the space name, the tab name and the pane name. Case does not matter. `sa142` finds `shop-api-142`.

<p align="center"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/media/match.png"><img alt="The query sa 142 finds the 2 rows of the space shop-api with the tabs SHOP-142 refunds and SHOP-142 tests. The query 142 sa finds the same 2 rows. Each matched letter shows in the accent color." src="docs/media/match.gif" width="760"></picture></p>

## Go back

With an empty query, the popup selects the previous session: the most recent row that is not the one you see. Press <kbd>Enter</kbd> to go there. Press Cmd-K and Enter again to come back.

<p align="center"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/media/back.png"><img alt="Cmd-K and Enter switch from the agent of shop-api to the agent of web-store. Cmd-K and Enter again return to shop-api." src="docs/media/back.gif" width="760"></picture></p>

## See the state of each agent

Each row shows the status of its agent and the age of its terminal. With [herdr-agent-badges](https://github.com/GuillemSerra/herdr-agent-badges) installed, a row also shows the badge of its state. A change of the settings shows at once, with no reload.

<p align="center"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/media/badges.png"><img alt="Seven rows. Each row shows a status glyph, the name, a state badge such as build or review, and the age. When a label changes, the badge of its row changes at once." src="docs/media/badges.gif" width="760"></picture></p>

## Keys

| Key | What it does |
|---|---|
| <kbd>⌘</kbd> <kbd>K</kbd> | Open the popup. You add this key in `keys.json`. |
| <kbd>↑</kbd> or <kbd>Ctrl</kbd>+<kbd>P</kbd> | Select the row above. |
| <kbd>↓</kbd> or <kbd>Ctrl</kbd>+<kbd>N</kbd> | Select the row below. |
| <kbd>Enter</kbd> | Show the selected row. |
| <kbd>Esc</kbd> | Close the popup. |

A click on a row shows it. A click on **esc** closes the popup. The [reference](docs/reference.md) lists the words for `herdr-app do`.

## How it works

```mermaid
flowchart LR
  A["Cmd-K"] --> B["main.js<br>rows of the open window"]
  B --> C["match.js<br>rank by your words"]
  D[("mods/agent-badges<br>settings.json")] -->|badges.js| B
  C -->|Enter| E["agent.focus or tab.select"]
```

The popup reads the open window each time it draws, so a status change shows at once. `match.js` ranks the rows and has no Herdr code. `main.js` reads the settings of the agent-badges mod with `badges.js`, and it reads them again when the folder changes. The [reference](docs/reference.md) has the details.

## Privacy and safety

> [!WARNING]
> Read the files before you install any mod.

This mod runs no program and reaches no network. [SECURITY.md](SECURITY.md) lists what it reads and what it keeps, and it tells you how to report a problem.

## Development

To run the tests or make the images again, read [CONTRIBUTING.md](CONTRIBUTING.md).

<sub>Draw the images again with `uv run --no-project --with fonttools python3 scripts/demo/render.py --badges ../herdr-agent-badges`, then `uv run --no-project --with fonttools python3 scripts/demo/brand.py`. They use a demo Herdr window with fictional data. [CONTRIBUTING.md](CONTRIBUTING.md) lists what they need.</sub>

## License

MIT. See [LICENSE](LICENSE). The demo fonts in `docs/demo/fonts/` keep their own licenses.
