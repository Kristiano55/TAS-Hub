# TAS Hub

A single-page launcher for Trackmania TAS sites. The top of the page is a night track with one checkpoint per site; below it there is a card for each site with an **Open** button.

## Sites

| # | Site | Link |
|---|------|------|
| 1 | SpeedTAS | https://kristiano55.github.io/SpeedTAS/ |
| 2 | Nadeo TAS (work in progress) | https://kristiano55.github.io/NadeoTAS-Test/ |
| 3 | Kacky Reloaded Project | https://kristiano55.github.io/Kacky-Reloaded-Project/?view=stats |
| 4 | TMTAS Exchange | https://tmtas.exchange/ |
| 5 | TMInterface | https://donadigo.com/tminterface/ |

## Features

- Keyboard shortcuts: press `1` to `5` to jump to a checkpoint, then `Enter` to open it.
- Remembers the last site you opened (stored in your browser only).
- Works on desktop and mobile; no build step, no dependencies besides Google Fonts.

## Adding a site

Edit the `sites` array near the bottom of `index.html`. Each entry has `id`, `name`, `url`, `desc`, `tags`, and optionally `own: true` (shows under "My projects") and `badge`.

## Hosting

It is a plain static page. To publish it with GitHub Pages: Settings → Pages → Source: *Deploy from a branch* → `main` / root.
