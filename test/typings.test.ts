import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { extractTypings } from "../scripts/typings-extract.ts";
import {
  ENUM_GAPS,
  EXPORT_GAPS,
  GAPS,
  REQUIREMENT_GAPS,
} from "../scripts/typings-gaps.ts";
import { TYPINGS } from "../src/lib/typings-data.ts";

test("the generated typings data matches the installed type definitions (run npm run sync-typings)", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(TYPINGS)), extractTypings());
});

test("the generated data describes the functions the rules depend on", () => {
  assert.deepEqual(TYPINGS["N/record"]?.functions.load, [
    [
      ["id", "type"],
      ["defaultValues", "id", "isDynamic", "type"],
    ],
  ]);
  assert.ok(TYPINGS["N/https"]?.functions.get, "re-exported http functions");
  assert.ok(TYPINGS["N/record"]?.enums.Type?.includes("CUSTOMER"));
  assert.equal(
    TYPINGS["N/file"]?.functions.load,
    0,
    "a function that also takes a plain id has no options shape",
  );
});

test("a member re-exported under a name its source module aliases is listed (https.delete)", () => {
  const https = extractTypings(false)["N/https"];
  assert.ok(https?.exports?.includes("delete"));
  assert.deepEqual(
    https?.functions.delete,
    TYPINGS["N/http"]?.functions.delete,
  );
});

test("each known typings gap is still a gap (remove it from scripts/typings-gaps.ts once fixed)", () => {
  const raw = extractTypings(false);
  for (const gap of GAPS) {
    const alternatives = raw[gap.module]?.functions[gap.fn];
    assert.ok(Array.isArray(alternatives), `${gap.module} ${gap.fn} exists`);
    for (const option of gap.options) {
      assert.ok(
        !(alternatives as [string[], string[]][]).some(([, known]) =>
          known.includes(option),
        ),
        `${gap.fn} now lists ${option}; remove the gap`,
      );
    }
  }
});

test("each known requirement gap is still a gap (remove it from scripts/typings-gaps.ts once fixed)", () => {
  const raw = extractTypings(false);
  for (const gap of REQUIREMENT_GAPS) {
    const alternatives = raw[gap.module]?.functions[gap.fn];
    assert.ok(Array.isArray(alternatives), `${gap.module} ${gap.fn} exists`);
    for (const option of gap.options) {
      assert.ok(
        (alternatives as [string[], string[]][]).every(([required]) =>
          required.includes(option),
        ),
        `${gap.fn} no longer requires ${option}; remove the gap`,
      );
    }
  }
});

test("a requirement gap leaves the option known and not required", () => {
  assert.deepEqual(TYPINGS["N/url"]?.functions.format, [
    [["domain"], ["domain", "params"]],
  ]);
});

test("each known member gap is still a gap (remove it from scripts/typings-gaps.ts once fixed)", () => {
  const raw = extractTypings(false);
  for (const gap of EXPORT_GAPS) {
    const exports = raw[gap.module]?.exports;
    assert.ok(Array.isArray(exports), `${gap.module} lists its exports`);
    assert.ok(
      !exports.includes(gap.name),
      `${gap.module} now exports ${gap.name}; remove the gap`,
    );
  }
});

test("each known enum-member gap is still a gap (remove it from scripts/typings-gaps.ts once fixed)", () => {
  const raw = extractTypings(false);
  for (const gap of ENUM_GAPS) {
    const members = raw[gap.module]?.enums[gap.enum];
    assert.ok(Array.isArray(members), `${gap.module} ${gap.enum} exists`);
    for (const member of gap.members) {
      assert.ok(
        !members.includes(member),
        `${gap.enum} now lists ${member}; remove the gap`,
      );
    }
  }
});

/** What a results page recorded: the first JSON block under "Results". */
function recordedResult(slug: string): unknown {
  const page = readFileSync(
    new URL(`../docs/verification/results/${slug}.md`, import.meta.url),
    "utf8",
  );
  const json = page.match(/^## Results\s+```json\r?\n([\s\S]*?)^```/m)?.[1];
  assert.ok(json, `${slug} has a recorded result`);
  return JSON.parse(json);
}

/** The members a results page recorded for each enum. */
function recordedEnums(slug: string) {
  const modules = recordedResult(slug) as Record<
    string,
    Record<string, unknown>
  >;
  return Object.entries(modules).flatMap(([module, enums]) =>
    Object.entries(enums).flatMap(([name, value]) => {
      if (value === null || typeof value !== "object") return [];
      if (!("count" in value)) {
        return [{ members: Object.keys(value), module, name }];
      }
      // An enum recorded by its count and shape alone (Currency) has no names.
      if (!("sameAsName" in value && "values" in value)) return [];
      const members = [
        ...(value.sameAsName as string[]),
        ...Object.keys(value.values as object),
      ];
      return [{ members, module, name }];
    }),
  );
}

test("the enum-member gaps are the names module-enum-entries recorded and the type definitions lack", () => {
  const raw = extractTypings(false);
  const sorted = (names: string[]) => [...names].sort();
  const compared: string[] = [];
  for (const slug of ["module-enum-entries", "module-enum-entries-writing"]) {
    for (const { members, module, name } of recordedEnums(slug)) {
      const typed = raw[module]?.enums[name];
      // noInvalidEnumMember checks only the enums the type definitions list.
      if (!typed) continue;
      compared.push(`${module} ${name}`);
      const gaps = ENUM_GAPS.filter(
        (gap) =>
          gap.module === module &&
          gap.enum === name &&
          gap.source === `docs/verification/results/${slug}.md`,
      ).flatMap((gap) => gap.members);
      assert.deepEqual(
        sorted(gaps),
        sorted(members.filter((member) => !typed.includes(member))),
        `${module} ${name}`,
      );
    }
  }
  assert.deepEqual(sorted(compared), [
    "N/error Type",
    "N/format/i18n Country",
    "N/format/i18n PhoneNumberFormatType",
    "N/query Operator",
    "N/query RelativeDateRange",
    "N/query SortLocale",
    "N/query Type",
    "N/recordContext ContextType",
    "N/runtime ContextType",
    "N/sftp Sort",
  ]);
});

test("the query.Type gaps are the names its results pages recorded and the type definitions lack", () => {
  type Recorded = { members: Record<string, string> };
  const pages = {
    "query-type-members": (
      recordedResult("query-type-members") as { "query.Type": Recorded }
    )["query.Type"],
    "query-type-members-more": recordedResult(
      "query-type-members-more",
    ) as Recorded,
  };
  const typed = extractTypings(false)["N/query"]?.enums.Type;
  assert.ok(typed);
  const gaps = ENUM_GAPS.filter(
    (gap) => gap.module === "N/query" && gap.enum === "Type",
  );
  const names = gaps.flatMap((gap) => gap.members);
  assert.equal(new Set(names).size, names.length, "no name is listed twice");
  for (const [slug, { members }] of Object.entries(pages)) {
    const missing: string[] = Object.keys(members).filter(
      (name) => !typed.includes(name) && !names.includes(name),
    );
    assert.deepEqual(missing, [], `${slug} recorded no other name`);
    const cited = gaps.filter(
      (gap) => gap.source === `docs/verification/results/${slug}.md`,
    );
    assert.ok(cited.length > 0, `a gap cites ${slug}`);
    for (const member of cited.flatMap((gap) => gap.members)) {
      assert.ok(Object.hasOwn(members, member), `${slug} has ${member}`);
    }
  }
});

test("an enum-member gap adds the member to the module's enum", () => {
  assert.ok(extractTypings(true)["N/crypto"]?.enums.HashAlg?.includes("MD5"));
  assert.ok(!extractTypings(false)["N/crypto"]?.enums.HashAlg?.includes("MD5"));
});

test("a member gap adds the member to the module's exports", () => {
  assert.ok(
    extractTypings(true)["N/util"]?.exports?.includes("isAsyncFunction"),
  );
  assert.ok(
    !extractTypings(false)["N/util"]?.exports?.includes("isAsyncFunction"),
  );
});

test("a member gap on a module without an export list is an error", () => {
  const gap = { module: "N/noSuchModule", name: "nope", source: "test" };
  EXPORT_GAPS.push(gap);
  try {
    assert.throws(
      () => extractTypings(true),
      /N\/noSuchModule has no export list/,
    );
  } finally {
    EXPORT_GAPS.splice(EXPORT_GAPS.indexOf(gap), 1);
  }
});

test("every overload of a function contributes its options", () => {
  const create = TYPINGS["N/task"]?.functions.create;
  assert.ok(Array.isArray(create));
  const known = new Set(create.flatMap(([, names]) => names));
  for (const option of ["scriptId", "deploymentId", "params", "taskType"]) {
    assert.ok(known.has(option), option);
  }
  const parse = TYPINGS["N/format"]?.functions.parse;
  assert.ok(Array.isArray(parse));
  assert.ok(parse.some(([, names]) => names.includes("timezone")));
});
