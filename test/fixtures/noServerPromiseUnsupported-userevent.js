/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/email', 'N/render'], (email, render) => {
	const afterSubmit = async () => {
		await email.send.promise({ author: 1, recipients: 1, subject: 's', body: 'b' });
		await render.xmlToPdf.promise({ xmlString: '<pdf/>' });
	};
	return { afterSubmit };
});
