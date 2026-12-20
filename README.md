# Ship Systems: Home, Nav Computer and Library

Three linked terminals for the ship in our D&D campaign, running as one page. Plain HTML, CSS and JavaScript. No build step and no dependencies.

## How to run
- **GitHub Pages:** push this folder to a repo, then in **Settings > Pages** choose the `main` branch and `/ (root)`. The site opens on the Home screen.
- **Locally:** open `index.html` in a browser. If saved data (course, log) doesn't persist, run a tiny local server instead: `python3 -m http.server`, then visit http://localhost:8000/

## The three screens
The buttons and links inside the page switch between them.
- **Home:** 2D flight-path map (zoom and pan), ship status, fuel, course, alerts, journey log. Full-screen views for Ship Status, Fuel, Journey Log (and each entry) and Destination Record.
- **Nav Computer:** 3D star map with a 2D top-down option, route plotting with **SET COURSE**, collapsible panels.
- **Library:** archive with breadcrumbs, shelves, records, Sol System and the ACS reference.

## Files
| File | What it holds |
|---|---|
| `index.html` | The markup for Home (`#hm`), Nav Computer (`#app`) and Library (`#libApp`), and the script and style links. |
| `css/style.css` | All styles: shared look, then Library, then Home. |
| `js/data.js` | **Edit here.** Planets, objects, outposts, Sol system, ACS records, archive records, ship state and the flight-path maths. All three screens read it. |
| `js/nav.js` | Nav Computer: star map and route plotting. |
| `js/library.js` | Library: archive browser. |
| `js/home.js` | Home: status, fuel, course, alerts and journey log. |
| `js/main.js` | Switches between the three screens. |

The scripts load in the order listed in `index.html`. Keep `data.js` first and `main.js` last.

## Things you will likely edit (in `js/data.js`)
- `SHIP`: ship name, system health values, fuel level and burn rate (placeholders for now).
- `REG`: archive records (military leaders, politicians, gangs, threats, lost vessels). The current entries are labelled samples.
- `PLN`: per-planet ACS status, population and species. It also holds notes that were once shown in a DM view. They are still in the file but no longer displayed.

## Saved state
Setting a course saves it, plus the navigation records and journey log, in the browser's local storage (key `shipState`). Clearing browser data resets it.
