define(['N/record'], (record) => {
	const onRequest = () => {
		// Exist at run time though the type definitions omit them (record-type-members).
		const gaps = [
			record.Type.ALLCLOSE_TEMPLATE,
			record.Type.CLOSE_TEMPLATE_TASK,
			record.Type.CONSTRUCTION_CHANGE_ORDER,
			record.Type.CONSTRUCTION_CONTRACT,
			record.Type.CONSTRUCTION_ESTIMATE,
			record.Type.CONSTRUCTION_UOM,
			record.Type.CONSTRUCT_PAYMENT_APPLICATION,
			record.Type.EXEMPTION_CERTIFICATE,
			record.Type.TRANSCRIPT,
			record.Type.CLIENT_SCRIPT,
		];
		// Undefined at run time: reported.
		return [gaps, record.Type.SCRIPT];
	};
	return { onRequest };
});
