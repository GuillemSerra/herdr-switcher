# Security

This mod lists the agents, tabs and spaces of your Herdr window. This page says what it does, and how to report a problem.

## What the mod does

- **It runs no program.**
- **It reaches no network.**
- **It reads** the agents, tabs, spaces and terminal labels of your open Herdr window, and the file `mods/agent-badges/settings.json` in your Herdr home folder. It watches the folder `mods/agent-badges`. It writes nothing there.
- **It changes the window only** when you pick a row: it runs `agent.focus` or `tab.select`.
- **It keeps** the keys of the last 30 rows that you saw or picked, in its own `localStorage` of Herdr. The keys are terminal addresses and tab ids. They hold no name and no text that you typed.

## Report a vulnerability

Do not open a public issue for a vulnerability.

1. Open the **Security** tab of this repository.
2. Select **Report a vulnerability**.
3. Say what you did, what happened, and what you expected.

Do not put a token or a private name in the report.
