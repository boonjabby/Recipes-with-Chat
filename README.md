# Recipes with Chat

An installable, local-first recipe app with checklists, timers, offline cooking pages and import/export. The app ships with an empty recipe collection; recipes are saved in IndexedDB on each device and are not uploaded.

## Add recipes

Choose **Import recipe**, copy the ChatGPT prompt, and request a `.json` or `.txt` recipe file. The prompt requests ingredient groups for Classic mode, method steps for Step-by-step mode, and a complete `flow` graph for Engineering Flow mode. Review the import preview before adding recipes. **My recipes** shows only recipes stored on the current device. Back up your recipes before clearing browser data or moving devices, then import the backup on the other device. Existing titles are skipped; give variations distinct titles.

Legacy recipe collections can be migrated by importing a JSON backup. Imported recipes remain local to the browser/device.

## Hosting

GitHub Pages: deploy from `main`, `/(root)`. Keep this repository's manifest ID and scope at `/Recipes-with-Chat/` to preserve the installed app identity. Bump the cache version in `sw.js` when changing offline assets.
