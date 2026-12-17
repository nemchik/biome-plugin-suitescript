/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// Markup held in a same-file const is static when the const is a literal or an
// expression-free template literal; one built from a variable is not.
define([], () => {
	const pageInit = (context) => {
		const markup = `
			<div class="overlay">
				<p>Please wait</p>
			</div>
		`;
		const panel = document.createElement("div");
		panel.innerHTML = markup;
		const name = context.currentRecord.getValue({ fieldId: "memo" });
		const greeting = `<p>${name}</p>`;
		panel.innerHTML = greeting;
		document.body.appendChild(panel);
	};
	return { pageInit };
});
