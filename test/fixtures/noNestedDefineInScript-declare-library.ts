// An ambient declaration in a library: the inner define is still an AMD define, so
// noMultipleDefine reports it.
declare function define(deps: string[], factory: (...modules: never[]) => unknown): void;

define([], () => {
	define([], () => ({ other: 1 }));
	return { helper: () => 1 };
});
