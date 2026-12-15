# GM Toolkit Fast Load (WFRP4e)

Fixes slow world loading for players caused by **WFRP4e GM Toolkit**.

## The problem
At startup, on every client, GM Toolkit runs `compileItems(["skill"])`, which loads **every item of every Item compendium as a full document** just to collect skill names (for the Group Test skill list). That is hundreds or thousands of documents, and each one also triggers system migration warnings in the console.

## What this module does
It intercepts only that one call (an Item compendium, no query, called from GM Toolkit's `compileItems`) and answers it from the compendium **index** (names and types only). Every other `getDocuments()` call is untouched. GM Toolkit's own files are not modified, so module updates do not undo the fix.

## Notes
- Needs no configuration. Setting *Use compendium index for the GM Toolkit skill list* turns it off if the Group Test skill list ever looks wrong.
- The toolkit uses only skill names from that list. If a future GM Toolkit version starts using other fields of those items (for example the rollable flag of traits), turn the setting off.
- If you use Babele, check once that skill names in the Group Test dialog are still translated.
- *Log to console* prints each compendium that was read from the index.

## Install
Copy `gm-toolkit-fast-load` into `Data/modules/` and enable it in the world (Foundry v13 or v14). Players need nothing special: the module is loaded for everyone.

## Tests
`node --test tests/logic.test.mjs`

## Foundry installation

Install through Foundry using this Manifest URL:

https://github.com/woopseg/gm-toolkit-fast-load/releases/download/v0.1.0/module.json
