# Trackmania TAS hub

A plain directory of sites for Trackmania tool-assisted speedruns.

| Site | Link | Type |
|------|------|------|
| TMTAS Exchange | https://tmtas.exchange/ | Records, Events, Tools |
| TMInterface | https://donadigo.com/tminterface/ | Tools |
| SpeedTAS | https://kristiano55.github.io/SpeedTAS/ | Competitions |
| Nadeo TAS (in progress) | https://kristiano55.github.io/NadeoTAS-Test/ | Records |
| Kacky Reloaded Project | https://kristiano55.github.io/Kacky-Reloaded-Project/?view=stats | Records |

## Use

- Hover or use `↑` `↓` (or `1`–`5`) to move through the list; the panel on the right shows the selected site.
- Click a site or press `Enter` to open it. `C` copies its link.
- On phones, tap a site to expand it, then tap *Open*.
- The last selected site is remembered in your browser.

## Adding a site

Add an entry to the `sites` array in `index.html` with `name`, `url`, `type`, `games` and `desc`. Set `wip: true` to mark it as in progress.

## Hosting

Static page, no build step. For GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root.
