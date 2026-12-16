define(['N/record'], (record) => {
	const loadCustomer = (id) => record.load.promise({ type: 'customer', id });
	return { loadCustomer };
});
