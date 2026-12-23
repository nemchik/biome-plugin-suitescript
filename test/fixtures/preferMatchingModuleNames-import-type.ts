// The name of a type-only import can need to differ: `(record: typeof record)` refers to itself (#272).
import type * as recordModule from 'N/record';

define(['N/record'], (record: typeof recordModule) => ({
	run: () => record.load({ id: 1, type: 'customer' }),
}));
