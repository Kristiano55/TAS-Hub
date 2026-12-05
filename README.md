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

- **Drive the track.** Click the track and hold `W` / `↑` (or the *Hold to drive* button on mobile). `S` brakes, `R` restarts, `Backspace` respawns at the last checkpoint.
- **Checkpoint splits and PB.** Each checkpoint shows your split against your personal best in green or red, like in Trackmania. Your best lap is saved.
- **Open from the track.** Press `Enter` or *Open CP* to open the site of the last checkpoint you passed. Hover a gate for a preview, click it to jump to its card.
- **Search and filters.** Search names, descriptions and tags (`/` to focus, `Esc` to clear). Filter by My project (SpeedTAS), Community or Favourites.
- **Favourites and visits.** Star a site to pin it to the top. Each card shows how many times you opened it, and the header shows your last visit.
- Number keys `1` to `5` jump to a checkpoint's card.
- Favourites, visit counts and your PB are stored in your browser only (localStorage).
- Works on desktop and mobile; no build step, no dependencies besides Google Fonts.

## Adding a site

Edit the `sites` array near the bottom of `index.html`. Each entry has `id`, `name`, `url`, `desc`, `tags`, and optionally `own: true` (shows under "My project") and `badge`.

## Hosting

It is a plain static page. To publish it with GitHub Pages: Settings → Pages → Source: *Deploy from a branch* → `main` / root.
