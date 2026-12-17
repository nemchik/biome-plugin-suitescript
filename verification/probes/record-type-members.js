/**
 * Does `record.Type.SCRIPT` exist at run time, and which `record.Type`
 * members exist that the type definitions lack? A legacy codebase dry run
 * (#237) met `noInvalidEnumMember` on `record.Type.SCRIPT`, which the type
 * definitions (@hitc/netsuite-types 2026.2.11, N/record.d.ts, 330 members in
 * `enum Type`) do not list; they list the script types' own members
 * (`CLIENT_SCRIPT`, `SCHEDULED_SCRIPT` and the like) only.
 *
 * It returns every own key of `record.Type` with its value, sorted, so one run
 * settles SCRIPT and any other member the type definitions miss: the results
 * page compares the list with the installed type definitions, never the probe
 * at run time. Read-only, no permission; the values are record type names,
 * not ids.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noInvalidEnumMember
 */
define(["N/record"], (record) => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        result[key] = fn();
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };
    t("typeof record.Type.SCRIPT", () => typeof record.Type.SCRIPT);
    t("record.Type.SCRIPT", () => String(record.Type.SCRIPT));
    t("record.Type member count", () => Object.keys(record.Type).length);
    t("record.Type", () => {
      const members = {};
      for (const key of Object.keys(record.Type).sort()) {
        members[key] = String(record.Type[key]);
      }
      return members;
    });
    return result;
  },
}));
