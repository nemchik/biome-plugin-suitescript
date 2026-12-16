define([], () => {
	const pageInit = (context) => {
		console.log(context.currentRecord.toSource());
	};
	return { pageInit };
});
