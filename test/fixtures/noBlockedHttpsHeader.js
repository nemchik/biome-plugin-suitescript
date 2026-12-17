/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(['N/https'], (https) => {
	const execute = () => {
		// Reported: NetSuite discards these values (verified for requestSuitelet).
		https.requestSuitelet({ scriptId: 'a', deploymentId: 'b', headers: { Via: '1.0 x', 'Content-Length': '0' } });

		// Left alone: a JSESSIONID value reached the target (C-048), and an ordinary header.
		https.requestSuitelet({ scriptId: 'a', deploymentId: 'b', headers: { JSESSIONID: 'x', 'X-Ok': '1' } });
	};
	return { execute };
});
