/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// N/types exists only in the type definitions: each runtime load below is reported.
import types from 'N/types';

define(['N/types', 'N/record'], (entryPoints, record) => {
	require(['N/types'], (t) => t);
	require('N/types');
	// A JSDoc import() is a comment, never a load.
	/** @param {import('N/types').EntryPoints.Suitelet.onRequestContext} context */
	const onRequest = (context) => record.load({ id: 1, type: 'customer' });
	return { onRequest };
});
