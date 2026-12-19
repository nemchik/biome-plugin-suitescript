# The account preference "Execute SuiteScript 2.0 Server Scripts as 2.1"

- **NetSuite version:** 2026.2
- **Account type:** sandbox ("Execute SuiteScript 2.x Server Scripts as" 2.0 throughout; "Execute SuiteScript 2.0 Server Scripts as 2.1" checked for this test, then unchecked again)
- **Date:** 2026-12-16
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: the preference on Setup > Company > General Preferences (field `SS_20_TO_21_SWITCH`) was checked and saved (a form diff before saving showed it as the only change), the 2.0 Suitelet of [engine-module-under-2-0-entry](engine-module-under-2-0-entry.md) and the 2.0 RESTlet of [record-decimal-trailing-zeros-saved](record-decimal-trailing-zeros-saved.md) and [rhino-leftovers](rhino-leftovers.md) were rerun with a same-origin `fetch` in the logged-in browser session, and the preference was unchecked and saved again (confirmed by reloading the page)
- **Script type:** Suitelet, RESTlet
- **Contradictions settled:** none
- **Issue:** [#232](https://github.com/nemchik/biome-plugin-suitescript/issues/232) (spec [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192))

Oracle's "Enabling SuiteScript 2.1" and "Troubleshooting SuiteScript 2.1 Migration Issues" pages say this preference runs 2.0-tagged **server** scripts in the 2.1 runtime without a retag. Every earlier verification ran with it unchecked.

## Test

No new script: the 2.0 scripts of three other pages, rerun unchanged with the preference checked.

- The 2.0 Suitelet that loads a 2.1-tagged, an untagged and a 2.0-tagged ES5 module, then a 2.1-tagged ES2015+ module ([engine-module-under-2-0-entry](engine-module-under-2-0-entry.md), Test).
- The 2.0 RESTlet, `GET check=9`: Rhino-only globals and syntax ([rhino-leftovers](rhino-leftovers.md), "Hand check: 2.0 against 2.1").
- The same 2.0 RESTlet, `GET check=4`: `setValue(616.00)` on a text field, saved and read back ([record-decimal-trailing-zeros-saved](record-decimal-trailing-zeros-saved.md), Test).

## Results

With the preference checked:

- **2.0 Suitelet:** response byte-identical to the 2.1 Suitelet's. `entry` and all three ES5 modules `{"promise":"function","toSource":"undefined","intl":"object","graal":"undefined","java":"undefined"}`; the ES2015+ module loaded and ran: `{"atLoad":{"promise":"function","toSource":"undefined","intl":"object"},"atCall":{"promise":"function","toSource":"undefined","intl":"object","template":"ok"}}`.
- **2.0 RESTlet, check 9:** `toSource` and `uneval` undefined, `__defineGetter__` a function, `java`, `Packages`, `JavaImporter` and `StopIteration` undefined, `print` a function, `for each` `THROWS: SyntaxError: <function>:1:15 Expected ( but found each ...`, engine `{"promise":"function","toSource":"undefined","intl":"object"}`. Response length 1450 characters, the same as the 2.1 RESTlet's.
- **2.0 RESTlet, check 4:** in memory `getValue` 616 (number); after save, `record.load` `name` and the text field `"616"`, the currency field 616 (text `"616.00"`), the float field 616 (text `"616.0"`); `lookupFields` `"616"`, `"616"`, `"616.00"`, `"616"`; SuiteQL `"616"`, `"616"`, 616, 616. The same as the 2.1 RESTlet.

After the preference was unchecked again, the 2.0 Suitelet's entry reported Rhino: `{"promise":"undefined","toSource":"function","intl":"undefined","graal":"undefined","java":"object"}`.

## Explanation

Oracle is right: with "Execute SuiteScript 2.0 Server Scripts as 2.1" checked, a 2.0-tagged server script runs on the 2.1 engine, and every 2.0/2.1 difference measured in this sandbox disappears: the engine fingerprint, Rhino-only globals and syntax, the saved text of `616.00`, and the ability to load an ES2015+ module. The preference applies to modules loaded by the 2.0 entry script too, which follows from [engine-module-under-2-0-entry](engine-module-under-2-0-entry.md): the entry script's engine is the modules' engine.

So the 2.0 side of every hand check in spec #192 depends on this preference being unchecked; in an account that checks it, or after NetSuite runs 2.0 as 2.1 for everyone, a 2.0-tagged server script behaves like 2.1.

Not tested: a 2.0 client script (the preference is for server scripts), the "Execute SuiteScript 2.x Server Scripts as 2.1" preference (since tested: it runs a 2.x script on Graal but leaves record creation on Rhino, [unrunnable-entry-scripts](unrunnable-entry-scripts.md), eighth round), and upload validation of a 2.0 file with the preference on (Oracle says it still follows the tag).

## Decision

No rule changes. The rules that report 2.0-only behavior in 2.0/2.x-tagged files (`noRestletStringReturn`, `noToSource`, `noModernSyntaxInSuiteScript20` and others) stay: their tags still choose Rhino in an account with the preference off, which is the default this sandbox ran, and their fix (retag as 2.1) is right either way. [The 2.0 vs 2.1 research page](../../research/suitescript-2-0-vs-2-1.md) cites this page for the preference.
