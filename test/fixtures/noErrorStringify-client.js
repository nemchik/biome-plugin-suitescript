define([], () => {
	const pageInit = () => {
		console.log(JSON.stringify(new Error('the browser decides')));
	};
	return { pageInit };
});
