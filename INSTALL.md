# Install brief for an agent

You are a coding agent. Your person asked you to install the `switcher` Herdr mod on this Mac. Follow these steps in order. When Cmd-K opens the popup, you are done.

`MOD_SRC` is the absolute path of the folder that holds this file. `HOME_DIR` is `$HERDR_APP_HOME` when it is set, else `~/.config/herdr-app`.

## Rules

- You must not edit other mods, the shipped layouts, or the files that Herdr generates in `HOME_DIR`.
- You must not edit `keys.json` before the person says yes in step 3.
- Do not drive the Herdr window of the person.

## 1. Check the machine

| Check | Command | If it fails |
| --- | --- | --- |
| macOS | `uname -s` prints `Darwin` | Stop. The mod is for the macOS Herdr app. |
| Herdr app | `command -v herdr-app` | Stop. Tell the person to install the Herdr app. |
| Other owner | `HOME_DIR/mods/switcher` exists without `main.js` | Stop and tell the person. Do not overwrite it. |

## 2. Install the mod

```sh
cd MOD_SRC && ./install.sh
```

Write the real path of `MOD_SRC`. The script checks a temp copy with `herdr-app check`, and it changes nothing when the check fails. It keeps any other file in `HOME_DIR/mods/switcher`. It does not edit `keys.json`. If it exits nonzero, show the person the exact error and stop.

## 3. Cmd-K: ask the person first

Read `HOME_DIR/keys.json`. Look at the `"global"` block:

- It has `"cmd-k": "mod.open:switcher"`: go to step 4.
- It has `cmd-k` with another command: tell the person which command it is. Ask which key the switcher must use. Do not replace the line.
- It has no `cmd-k`: ask the person for a yes before you add `"cmd-k": "mod.open:switcher"`. After the yes, add that one line and keep the rest of the file.

## 4. Check the mod

```sh
herdr-app check HOME_DIR/mods/switcher
```

It must exit 0 and print `check passed: <path>`. A `WARN` line after it is not a failure. If it exits nonzero, show the person the exact error and stop.

## 5. Show the result

Tell the person to press Cmd-K, type part of a name, and press Enter. Then report:

- the checks of step 1,
- the result of steps 2 and 4,
- whether you added `cmd-k` to `keys.json`,
- that the rows show a state badge only when the [herdr-agent-badges](https://github.com/GuillemSerra/herdr-agent-badges) mod is installed.

To remove the mod later, delete `HOME_DIR/mods/switcher`, and remove the `cmd-k` line from `keys.json`.
