// Matrix: a tagged client script whose calls are split over several lines.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(['N/currentRecord'], (currentRecord) => {
	function pageInit() {
		log
			.debug({ title: 'loaded', details: 'a' });
		localStorage
			.setItem('sessionToken', 'a');
		window
			.parent
			.postMessage({ ready: true }, '*');
		window
			.addEventListener('message', (event) => {
				document
					.querySelector('#a')
					.insertAdjacentHTML('beforeend', event.data);
				document
					.write(event.data);
			});
		currentRecord
			.bogus();
	}
	return { pageInit };
});
