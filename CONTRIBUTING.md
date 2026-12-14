# Contributing

This page tells you how to run the tests, make the README images again, and find a file.

## Tests and images

Run the tests:

```sh
node --test
```

`render.test.mjs` needs `gpui-kit.d.ts`, the element API of your Herdr. Run `herdr-app check .` in this folder to write it. Without the file, the stub turns off the element method check and says so. The render tests still run. CI runs them that way.

Make the images again. The command starts a second Herdr window with fictional data, so it needs macOS, `Herdr.app`, `herdr-app`, `hc`, `uv`, `ffmpeg` and `rsvg-convert` (`brew install ffmpeg librsvg`). It also needs a clone of herdr-agent-badges beside this folder, or `--badges PATH`. Before it opens the window, `up` waits until nobody has touched the keyboard or the mouse for 20 s. If you touch them while the window opens, `up` stops. The network calls are the `update-guard` check of the Herdr release feed, and the `fonttools` download of `uv` on a first run. Read `scripts/demo/` for the details.

```sh
uv run --no-project --with fonttools python3 scripts/demo/render.py --badges ../herdr-agent-badges
uv run --no-project --with fonttools python3 scripts/demo/brand.py
```

| File | What it does |
| --- | --- |
| `mod.json` | The popup: its place, its size and its title. |
| `main.js` | The `Switcher` view: the rows, the keys, the badges and the scripted words. |
| `match.js` | The rank of the rows. No Herdr imports, so `node --test` can load it. |
| `badges.js` | The reader of the agent badges contract. Do not change it here: a copy of the same file is in each host repo, and `badges.test.mjs` and `badges.fixture.json` test it. |
| `host-stub.mjs` | A stand-in for the Herdr modules, for `render.test.mjs`. |
| `install.sh` | Copies the runtime files into Herdr, after a check. |
| `INSTALL.md` | The install brief for a coding agent. |
| `RECIPE.md` | The brief to build this mod again from an empty folder. |
| `docs/` | The brand kit, the media and the [reference](docs/reference.md). |
| `scripts/demo/` | The script that draws every image, and its fictional data. |
| `LICENSE` | The MIT license. |
