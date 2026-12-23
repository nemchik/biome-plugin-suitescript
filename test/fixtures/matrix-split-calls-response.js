// Matrix: a tagged Suitelet whose calls on the response, a form and JavaScript's own objects
// are split over several lines.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/ui/serverWidget'], (serverWidget) => {
	const onRequest = (context) => {
		const form = serverWidget
			.createForm({ title: 'A' });
		form
			.addField({ id: 'total', type: serverWidget.FieldType.CURRENCYY });
		const token = Math
			.random()
			.toString(36);
		context
			.response
			.setHeader({ name: 'Server', value: token });
		context
			.response
			.setHeader({ name: 'X-Total' });
		try {
			JSON
				.parse("{'a': 1}");
		} catch (e) {
			context
				.response
				.write({
					output: JSON
						.stringify(e),
				});
		}
		throw JSON
			.stringify(new Error('failed'));
	};
	return { onRequest };
});
