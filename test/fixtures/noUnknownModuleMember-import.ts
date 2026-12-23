// In TypeScript an import used only as a type is dropped by the compiler, with or
// without `type`. Only a name the code reads as a value is reported.
import type { EntryPoints } from "N/types";
import { type Record as Loaded, load, lod } from "N/record";
import { ClientCurrentRecord, get } from "N/currentRecord";
import { Search, create, type Result, serch, type Colunm } from "N/search";
import type { Misspelled } from "N/file";
import { Folder } from "N/file";

export type Held = Folder | Misspelled | Colunm;
export interface Extended extends Search {
  held: typeof Folder;
}
export const onRequest = (_context: EntryPoints.Suitelet.onRequestContext) => {
  const current: ClientCurrentRecord = get();
  const loaded: Loaded = load({ id: 1, type: "customer" });
  const search = create({ type: "customer" }) as Search;
  const results: Result[] = [];
  lod({ id: 1 });
  return { current, loaded, results, search, serch };
};
