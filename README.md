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

- Hover a site, or use the arrow keys or `1`–`5`. The panel on the right takes that site's colour and shows what it is.
- Click a site or press `Enter` to open it. `C` copies its link.
- On phones, tap a site or swipe the coloured panel left and right.
- The last selected site is remembered in your browser.

## Adding a site

Add an entry to the `sites` array in `index.html` with `name`, `short` (initials, shown when there is no logo), `logo` (Discord server icon URL, optional), `url`, `kind`, `games` (array), `desc`, and a colour pair `c` (background) / `on` (text). Set `wip: true` to mark it as in progress.

## Hosting

Static page, no build step. For GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root.
