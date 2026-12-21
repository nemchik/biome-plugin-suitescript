// The same module with an N/ import: every rule reads it as a scheduled script.
import runtime from 'N/runtime';

export function execute() {
	console.log(runtime.executionContext);
	window.alert('done');
}
