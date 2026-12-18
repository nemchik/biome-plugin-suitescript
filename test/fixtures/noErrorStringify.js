define(['N/log'], (log) => {
	const onRequest = (context) => {
		const failed = new Error('Order not found');
		log.error('a', JSON.stringify(new Error('Order not found')));
		log.error('b', JSON.stringify(new TypeError('bad type')));
		log.error('c', JSON.stringify(failed));
		const unset = new Error();
		unset.message = 'A message';
		log.error('d', JSON.stringify(unset));
		log.error('e', JSON.stringify({ message: failed.message }));
		try {
			context.response.write('ok');
		} catch (e) {
			log.error('f', JSON.stringify(e));
		}
	};
	return { onRequest };
});
