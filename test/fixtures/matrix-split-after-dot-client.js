// Matrix: a tagged client script whose calls break after a dot.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([], () => {
	function pageInit() {
		window.parent.
			postMessage({ ready: true }, '*');
		window.
			addEventListener('message', (event) => {
				console.log(event.data);
			});
	}
	return { pageInit };
});
