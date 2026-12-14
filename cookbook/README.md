# Acree Family Cookbook

A static recipe site. One page (`index.html`) renders every recipe from a JSON file.

## Add a recipe
1. Copy `recipes/_template.json` to `recipes/<id>.json` and fill it in.
2. Add `<id>` to the list in `recipes/index.json`.

## House rules for amounts
| kind | unit | used for |
|---|---|---|
| `dry` | `g` only | flour, sugar, butter, solids |
| `small` | `tsp` or `Tbsp` | salt, spices, leaveners |
| `wet` | `tsp`, `Tbsp` or `cup` | liquids and purees |
| `count` | none | eggs, onions; `grams_each` covers part eggs |
| `note` | none | `text` shown as is and never scaled, such as a pinch |

A `wet` item may use `ml` when the source gives millilitres. `yield.label` replaces "Makes N" when a recipe scales by something other than servings, such as turkey weight.

- `est: true` marks a gram weight converted from a cup measure.
- `ref` is the original measure, shown at base size only.
- `qty_max` makes a range. `packet` shows yeast packets.
- Write step amounts as `{id}` so they scale. `derived` holds counts such as pieces of dough.

## Sources
List every source under `"sources"`. Use role `adapted from` for the original recipe and `reference` for anything else you drew on. A web `url` becomes a link; leave it empty for a book.

## Photos, notes and status
- Recipe photos go in `photos/<id>/` and are listed under `"photos"`.
- Family notes: the form on each recipe sends the note to a Google Sheet through the web app address in `notes_api` (in `recipes/index.json`). A note shows on the site once its Approved box is ticked. The script is in `notes-backend/Code.gs`.
- The Recipes tab of that sheet sets each recipe's status. Votes come from approved notes.
- With `notes_api` empty, notes stay on the visitor's device.

## Publish
Repo Settings → Pages → deploy from the main branch root. Open the site from the Pages URL; it will not load straight from a folder.
