define(['N/record'], (record) => {
	const pageInit = async () => {
		await record.load.promise({ type: 'customer', id: 1 });
	};
	return { pageInit };
});
