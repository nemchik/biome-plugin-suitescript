// Matrix: a tagged client script whose calls are split over several lines.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(['N/currentRecord'], (currentRecord) => {
	function pageInit(context) {
		log
			.debug({ title: 'loaded', details: 'a' });
		localStorage
			.setItem('sessionToken', 'a');
		window
			.parent
			.postMessage({ ready: true }, '*');
		window
			.addEventListener('message', (event) => {
				console.log(event.data);
			});
		document
			.querySelector('#a')
			.insertAdjacentHTML('beforeend', context.mode);
		document
			.write(context.mode);
		currentRecord
			.bogus();
	}
	return { pageInit };
});
