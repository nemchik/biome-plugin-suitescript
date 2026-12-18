/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/email', 'N/commerce/recordView'], (email, recordView) => {
	const onRequest = (context) => {
		const message = { author: 1, body: 'b', recipients: 2, subject: 's' };
		// Reported: a scalar where NetSuite requires an array.
		email.send({ ...message, cc: 3 });
		email.send({ ...message, bcc: 'someone@example.invalid' });
		email.send.promise({ ...message, cc: `${context.request.parameters.cc}` });
		recordView.viewItems({ fields: 'itemid', ids: [1, 2] });
		// Not reported: arrays, values the rule cannot see, a scalar recipients,
		// and options of other functions.
		email.send({ ...message, bcc: [3, 'someone@example.invalid'], cc: [3] });
		email.send({ ...message, cc: context.request.parameters.cc });
		email.send({ ...message, recipients: 'someone@example.invalid' });
		recordView.viewItems({ fields: ['itemid'], ids: [1] });
		recordView.viewWebsite({ fields: 'displayname', id: 1 });
		const cc = 3;
		const mail = { send: (options) => options };
		mail.send({ cc });
	};
	return { onRequest };
});
