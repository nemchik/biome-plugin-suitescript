/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([
	'N/documentCapture',
	'N/https',
	'N/llm',
	'N/sso',
	'N/task',
	'N/workbook',
], (documentCapture, https, llm, sso, task, workbook) => {
	const onRequest = (context) => {
		// Errors: NetSuite rejects `external` (docs/verification/results/https-request-suitelet.md).
		https.requestSuitelet({ deploymentId: 'customdeploy_a', external: true, scriptId: 'customscript_a' });
		https.requestSuitelet.promise({ deploymentId: 'customdeploy_a', external: true, scriptId: 'customscript_a' });
		// Warnings: members and options the type definitions mark deprecated.
		llm.generateText({ ociConfig: { compartmentId: 'c' }, prompt: 'p' });
		llm.getRemainingFreeUsage();
		llm.getRemainingFreeEmbedUsage.promise();
		documentCapture.getRemainingFreeUsage();
		sso.generateSuiteSignOnToken({ suiteSignOnId: 'customsso_a' });
		task.create({ ociConfig: {}, taskType: task.TaskType.DOCUMENT_CAPTURE });
		workbook.createMeasure({ aggregation: 'SUM', expression: 'e', label: 'l' });
		// Not reported.
		https.requestSuitelet({ deploymentId: 'customdeploy_a', scriptId: 'customscript_a', urlParams: { a: 1 } });
		llm.getRemainingUsage();
		llm.generateText({ prompt: 'p' });
		task.create({ scriptId: 'customscript_a', taskType: task.TaskType.SCHEDULED_SCRIPT });
		const options = { external: true, ociConfig: {} };
		context.response.write({ output: JSON.stringify(options) });
	};
	return { onRequest };
});
