// A default import beside named or namespace ones. Each line with a comment is reported.
import rec, { Type } from "N/record"; // reported
import search, { create } from "N/search";
import file, * as f from "N/file"; // reported: the namespace is the module

export const names = [rec, Type, search, create, file, f];
