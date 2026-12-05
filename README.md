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

- Search by name, description, game or type.
- Filter by type (Records, Events, Tools, Competitions).
- Keyboard: `/` search, `↑` `↓` move, `Enter` open, `Esc` clear.

## Adding a site

Add an entry to the `sites` array in `index.html` with `name`, `url`, `type` (array), `games` and `desc`. Set `wip: true` to mark it as in progress. New types appear as filter buttons automatically.

## Hosting

Static page, no build step. For GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root.
