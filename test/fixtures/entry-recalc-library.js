define([], () => {
	// A library may name a function recalc: nothing here says it is a client script.
	const recalc = (totals) => totals;
	return { recalc };
});
