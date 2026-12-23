// `import x = A.b` names a namespace's member and makes no module, so the nested define is
// NetSuite's to refuse, as in a file without it (#352).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import Level = Shared.Level;
define([], () => {
	define([], () => ({ other: 1 }));
	return { onRequest: () => Level };
});
