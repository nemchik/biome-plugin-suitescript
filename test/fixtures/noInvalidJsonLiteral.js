define([], () => {
	const execute = () => {
		JSON.parse('{"mykey" : 1, }');
		JSON.parse('b');
		JSON.parse(`[1, 2,]`);
		JSON.parse("{'single': 'quotes'}");
		JSON.parse('{"mykey" : 1}');
		JSON.parse("[\"a\", \"b\\n\"]");
		JSON.parse(`{"ok": true}`);
		JSON.parse('{"escaped": "it\'s"}');
		JSON.parse(context.request.body);
		JSON.parse(`{"id": ${1}, }`);
	};
	return { execute };
});
