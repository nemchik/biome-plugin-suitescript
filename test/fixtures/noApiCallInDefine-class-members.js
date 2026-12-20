/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// A constructor and an instance field run on `new`, and a getter or a setter when its
// property is used, here inside the entry point: none of them runs while the define
// callback runs.
define(['N/record', 'N/runtime', 'N/search'], (record, runtime, search) => {
	class Orders {
		type = record.Type.SALES_ORDER;
		user = runtime.getCurrentUser();
		constructor() {
			this.draft = record.create({ type: 'customer' });
		}
		get open() {
			return search.create({ type: 'salesorder' });
		}
		set customer(id) {
			record.submitFields({ type: 'customer', id, values: {} });
		}
	}
	const settings = {
		get env() {
			return runtime.envType;
		},
	};
	const onRequest = (context) => {
		const orders = new Orders();
		context.response.write(`${orders.type} ${settings.env}`);
	};
	return { onRequest };
});
