// An untagged Suitelet whose define is given its factory by name (#286): its entry points
// imply the type, and the factory's code runs on the server.
define([], makeSuitelet);

function makeSuitelet() {
	const onRequest = (context) => context.response.write(window.location.href);
	return { onRequest };
}

// Outside the factory, so on no known side.
function browserTitle() {
	return document.title;
}
