# Acree Family Cookbook

A static recipe site. One page (`index.html`) renders every recipe from a JSON file.

## Add a recipe
1. Copy `recipes/_template.json` to `recipes/<id>.json` and fill it in.
2. Add `<id>` to the list in `recipes/index.json`. Set the recipe's `category` to one of the ids in `categories` in `recipes/index.json` (breads, appetizers, soups, mains, sides, desserts); the home page groups recipes by it, and anything else lands under "Other". The home page sorts each section alphabetically by title, so the position in the list doesn't matter.

## House rules for amounts
| kind | unit | used for |
|---|---|---|
| `dry` | `g` only | flour, sugar, butter, solids |
| `small` | `tsp` or `Tbsp` | salt, spices, leaveners |
| `wet` | `tsp`, `Tbsp` or `cup` | liquids and purees |
| `count` | none | eggs, onions; `grams_each` covers part eggs |
| `note` | none | `text` shown as is and never scaled, such as a pinch |

Volumes are US units only (`tsp`, `Tbsp`, `cup`); the page never shows millilitres. Convert a metric source to US volume and put the source's own measure in `ref`. `yield.label` replaces "Makes N" when a recipe scales by something other than servings, such as turkey weight.

- `est: true` marks a gram weight converted from a cup or spoon measure. The page shows it as `≈ 330 g` with the original measure in parentheses under it, e.g. `(2¾ cups)`, and a note above the ingredient list explains the ≈.
- `ref` is the original measure as written. For an `est` item also give `ref_qty` (a number) and `ref_unit` (`tsp`, `Tbsp` or `cup`): the parenthesised measure is computed from them, so it scales with the batch. `ref_note` holds extra text such as `printed: ½ cup`, shown under the name at base size only. For any other item, `ref` shows in parentheses under the name at base size only.
- `qty_max` makes a range. `packet` shows yeast packets.
- `scale_rate` slows how an item grows when the batch gets bigger: with `0.5`, a double batch gets 1½ times that item. Smaller batches still scale normally.
- Write step amounts as `{id}` so they scale. Wrap words in `**double asterisks**` to bold them in a step or note. `derived` holds counts such as pieces of dough.

## Sources
List every source under `"sources"`. Use role `adapted from` for the original recipe and `reference` for anything else you drew on. A web `url` becomes a link; leave it empty for a book.

## Layout
Ingredients come first, in two columns on a tablet and one on a phone. The steps run full width below them, then Notes. A group is never split across columns. For a recipe with several parts, name the groups by component ("Sauce", "Chicken and coating") in cooking order instead of by measure type. To head a stretch of steps, make that step an object with a `section`: `{"section": "Make the sauce", "text": "..."}`. Numbers keep counting across sections, and plain-string steps still work.

## Photos, notes and status
- Recipe photos go in `photos/<id>/` and are listed under `"photos"`.
- Step photos go in `photos/<id>/steps/`. A step is normally a string. To add photos, make it an object: `{"text": "Shape the dough.", "photos": [{"file": "photos/<id>/steps/03-shaping.jpg", "caption": "Seam side down"}]}`. `caption` is optional. Photos sit under the step text in a grid (about two across on a phone, three or four on a tablet), 4:3 and cropped to fit, so shoot landscape. Tapping a step photo opens it enlarged.
- Print and Share: a recipe link can carry a batch size as `#<id>/<n>` (a whole number from 1 to 200; anything else opens at the base size). The Share button sends that link at the size on screen, and Print uses the print layout.
- Last updated: the home page shows the date of the newest commit that touched `cookbook/` (read from the GitHub API). If that lookup fails, it shows `updated` from `recipes/index.json`, so bump that date when you push.
- Family notes: the form on each recipe sends the note to a Google Sheet through the web app address in `notes_api` (in `recipes/index.json`). A note shows on the site once its Approved box is ticked. The script is in `notes-backend/Code.gs`.
- A note can carry up to 4 photos (`MAX_PHOTOS` in `Code.gs`). Until the script is redeployed, the page falls back to one photo per note.
- After changing `notes-backend/Code.gs`, paste it into the Apps Script editor, then use Deploy → Manage deployments → edit (pencil) → New version. This keeps the web app address the same, so `notes_api` does not change.
- The Recipes tab of that sheet sets each recipe's status. Votes come from approved notes.
- With `notes_api` empty, notes stay on the visitor's device.

## Publish
Repo Settings → Pages → deploy from the main branch root. Open the site from the Pages URL; it will not load straight from a folder.
