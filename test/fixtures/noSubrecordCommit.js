/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(['N/record'], (record) => {
	const execute = () => {
		// Reported: a subrecord of a standard-mode record has no commit() or cancel().
		const rec = record.load({ type: 'customer', id: 1 });
		const address = rec.getSubrecord({ fieldId: 'billingaddress' });
		address.setValue({ fieldId: 'city', value: 'Austin' });
		address.commit();
		record
			.create({ type: 'salesorder', isDynamic: false })
			.getSublistSubrecord({ sublistId: 'item', fieldId: 'inventorydetail', line: 0 })
			.cancel();

		// Left alone: a dynamic-mode record's subrecords have commit() and cancel().
		const dynamic = record.load({ type: 'customer', id: 1, isDynamic: true });
		dynamic.getSubrecord({ fieldId: 'billingaddress' }).commit();
		dynamic.getCurrentSublistSubrecord({ sublistId: 'addressbook', fieldId: 'addressbookaddress' }).cancel();

		// Left alone: a record whose mode is not known here.
		const unknown = (r) => r.getSubrecord({ fieldId: 'billingaddress' }).commit();
		let detail;
		detail = rec.getSublistSubrecord({ sublistId: 'item', fieldId: 'inventorydetail', line: 0 });
		detail.commit();

		// Left alone: line commits and commit() on objects that are not subrecords.
		rec.commitLine({ sublistId: 'item' });
		const transaction = db.begin();
		transaction.commit();
		const other = rec.getSubrecordIds();
		other.commit();
		address.commitLine();
		return unknown;
	};
	return { execute };
});
