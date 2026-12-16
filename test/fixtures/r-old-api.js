define([], () => {
	const onRequest = (context) => {
		window.nlapiLoadRecord('x', 1);
		rec.getLineItemValue('item', 'id', 1);
		rec.getFieldValue('name');
		rec.setFieldValue('name', 'x');
		record.getValue({ fieldId: 'name' });
		// Methods only 1.0 objects have (the upgrade skill's object mapping).
		search.runSearch().forEachResult(each);
		field.setMandatory(true);
		rec.viewSubrecord('billingaddress');
		rec.getLineItemMatrixValue('price', 'price', 1, 1);
		context.getSessionObject('key');
		response.setCDNCacheable('CACHE_DURATION_SHORT');
		// Generic names an ordinary object may have are left alone.
		file.getName();
		rec.getId();
		helper.commit();
		try {
			run();
		} catch (e) {
			e.getCode();
			e.getUserEvent();
			other.getCode();
			other.getUserEvent();
		}
	};
	return { onRequest };
});
