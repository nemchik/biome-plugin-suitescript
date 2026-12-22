/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// TypeScript: a type, an enum, a namespace or a `declare` is not a use of the global. Only
// the two values at the end are.
import type { EntryPoints } from "N/types";

declare const process: { env: Record<string, string> };
enum Event {
  Create,
}
namespace history {
  export const last = 1;
}
interface Row extends Node {
  file: File;
  request: Request | Response;
  screen: typeof screen;
}
class Handler implements EventTarget {
  document?: Document;
}
type Name = typeof window.name;
const asRow = (value: unknown) => value as HTMLElement;
const list = new Map<Element, Blob[]>();

export const onRequest = (context: EntryPoints.Suitelet.onRequestContext, row: Row): Name => {
  const all = [context, row, process.env, Event.Create, history.last, asRow, list, Handler];
  const typed = (<Window>window) as Window;
  class Custom extends EventTarget {}
  return String([all, typed, Custom]);
};
