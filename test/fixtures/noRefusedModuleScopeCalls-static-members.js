/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// A static field and a static block run as the class is defined, while the define
// callback runs.
define(['N/record'], (record) => {
	class Config {
		static TYPE = record.Type.SALES_ORDER;
		static draft;
		static {
			Config.draft = record.create({ type: 'customer' });
		}
	}
	const onRequest = (context) => {
		context.response.write(Config.TYPE);
	};
	return { onRequest };
});
