/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(['N/search'], (search) => {
	let count = 0;
	const execute = async ({ type } = {}) => `${type}${count}${search?.Type ?? ''}`;
	return { execute };
});
