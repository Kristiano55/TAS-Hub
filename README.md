# Trackmania TAS hub

A plain directory of sites for Trackmania tool-assisted speedruns.

| Site | Link | Type | Discord |
|------|------|------|---------|
| TMTAS Exchange | https://tmtas.exchange/ | Records, events, tools | https://discord.gg/XPg7f2jRPw |
| TMInterface | https://donadigo.com/tminterface/ | Tool | https://discord.gg/tD4rarRYpj |
| ForeverTAS | https://github.com/Skycrafter-dev/ForeverTAS | Tool | https://discord.gg/Be8DEqdw7F |
| TICK | https://tmtas.exchange/tas-tools | Tool | https://discord.gg/J7wxWBAzab |
| SpeedTAS | https://kristiano55.github.io/SpeedTAS/ | Competition | https://discord.gg/CCPP9FRHdx |
| Nadeo TAS (in progress) | https://kristiano55.github.io/NadeoTAS/ | Records | https://discord.gg/tD4rarRYpj (TMInterface) |
| TASmania | https://discord.gg/QJApGav5pN | Competition | same |
| Kacky Reloaded Project | https://kristiano55.github.io/Kacky-Reloaded-Project/?view=stats | Records | https://discord.gg/VQ8gWQsDye |

## Use

- Sites are grouped into Records and events, Tools and Competitions. Each row shows the community's Discord icon and the games it covers.
- Hover a row, or use the arrow keys or `1`–`8`. The coloured panel on the right stays on screen and shows the selected site.
- Click a row or press `Enter` to open the site. `D` opens its Discord, `C` copies the link.
- On phones, tap a row to show it in the panel, or swipe the panel left and right.
- Each site has its own link, e.g. `#speedtas` or `#tmtas-exchange`, so you can share a direct link to it.

## ForeverTAS condition helper

A Claude artifact (https://claude.ai/artifact/CT1ddKhGZ7NRUZnvECifc3), opened from the ForeverTAS panel. You describe a condition in plain words, Claude writes ForeverTAS condition lines using the visitor's own Claude plan (no API key), and the page checks every line against the [condition reference](https://github.com/Skycrafter-dev/ForeverTAS/blob/main/docs/CONDITIONS.md). It only writes simple conditions (speed, position, triggers, checkpoints, laps, inputs, wheels; at most 4 lines).

Source is in `forevertas/conditions/`: `catalog.js` (names, and which are in the simple set), `validate.js` (the checker), `prompt.js` (Claude's instructions), `app.js` and `index.html`. Outside claude.ai the page still works as a checker. Tests: `node --test forevertas/conditions/validate.test.mjs`. To update the artifact, republish those five files to it.

## Adding a site

Add an entry to the `sites` array in `index.html` with `name`, `short` (initials, shown when there is no logo), `logo` (Discord server icon URL, optional), `discord` (invite code, optional), `group` (Records and events, Tools or Competitions), `gs` (short games label for the list, optional), `url`, `kind`, `games` (array), `desc`, an optional `extra` button (`{label, href}`), and a colour pair `c` (background) / `on` (text). Set `wip: true` to mark it as in progress.

## Hosting

Static page, no build step. For GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root.
