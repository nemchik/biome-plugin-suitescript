// The upgrade skill counts a require() wrapper as 2.x too.
require(['N/log'], (log) => {
	nlapiLogExecution('DEBUG', 'x', 1);
});
