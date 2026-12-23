import { type RuleData, typingsDirectory } from "../sources.ts";

export default {
  cases: [
    ["r-typings.js", 1],
    ["r-factories.js", 0],
    ["r-realworld.js", 0],
  ],
  description:
    "No option the type definitions do not list for a module function (`record.load({ typ: 'x' })`)",
  preset: "strict",
  sources: [typingsDirectory()],
} satisfies RuleData;
