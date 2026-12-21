// ES matrix (#271): an untagged TypeScript library (an N/ import, no entry point) runs a
// query at module scope; a script that lists it is refused.
import * as query from 'N/query';

const rows = query.runSuiteQL({ query: 'SELECT id FROM customer' });

export function firstRow() {
	return rows;
}
