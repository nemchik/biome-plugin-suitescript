/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/record'], (record) => {
	const beforeSubmit = (context) => {
		const rec = context.newRecord;
		// Reported: a 2.1 subrecord has no commit() or cancel().
		const address = rec.getSubrecord({ fieldId: 'billingaddress' });
		address.setValue({ fieldId: 'city', value: 'Austin' });
		address.commit();
		rec.getCurrentSublistSubrecord({ sublistId: 'item', fieldId: 'inventorydetail' }).cancel();
		let detail;
		detail = rec.getSublistSubrecord({ sublistId: 'item', fieldId: 'inventorydetail', line: 0 });
		detail.commit();
		const legacy = rec.editSubrecord('addressbook');
		legacy.cancel();

		// Left alone: line commits and commit() on objects that are not subrecords.
		rec.commitLine({ sublistId: 'item' });
		rec.cancelLine({ sublistId: 'item' });
		const transaction = db.begin();
		transaction.commit();
		const other = rec.getSubrecordIds();
		other.commit();
		address.commitLine();
	};
	return { beforeSubmit };
});
