define(['N/log'], (log) => {
	function Transaction(name) {
		this.name = name;
	}
	const execute = () => {
		const obj = new Transaction('myTrans');
		log.debug('Transaction', Transaction.toSource());
		log.debug('Transaction Obj', obj.toSource());
		log.debug('JSON', JSON.stringify(obj));
		log.debug('String', obj.toString());
	};
	return { execute };
});
