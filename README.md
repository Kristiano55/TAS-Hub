# Trackmania TAS hub

A plain directory of sites for Trackmania tool-assisted speedruns.

| Site | Link | Type | Discord |
|------|------|------|---------|
| TMTAS Exchange | https://tmtas.exchange/ | Records, events, tools | https://discord.gg/XPg7f2jRPw |
| TMInterface | https://donadigo.com/tminterface/ | Tool | https://discord.gg/tD4rarRYpj |
| ForeverTAS | https://github.com/Skycrafter-dev/ForeverTAS | Tool | https://discord.gg/Be8DEqdw7F |
| TICK | https://tmtas.exchange/tas-tools | Tool | https://discord.gg/J7wxWBAzab |
| SpeedTAS | https://kristiano55.github.io/SpeedTAS/ | Competition | https://discord.gg/CCPP9FRHdx |
| Nadeo TAS (in progress) | https://kristiano55.github.io/NadeoTAS-Test/ | Records | none |
| Kacky Reloaded Project | https://kristiano55.github.io/Kacky-Reloaded-Project/?view=stats | Records | https://discord.gg/VQ8gWQsDye |

## Use

- Hover a site, or use the arrow keys or `1`–`7`. The panel on the right takes that site's colour and shows what it is.
- Click a site or press `Enter` to open it. `C` copies its link.
- On phones, tap a site or swipe the coloured panel left and right.
- The last selected site is remembered in your browser.

## Adding a site

Add an entry to the `sites` array in `index.html` with `name`, `short` (initials, shown when there is no logo), `logo` (Discord server icon URL, optional), `discord` (invite code, optional), `url`, `kind`, `games` (array), `desc`, and a colour pair `c` (background) / `on` (text). Set `wip: true` to mark it as in progress.

## Hosting

Static page, no build step. For GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root.
