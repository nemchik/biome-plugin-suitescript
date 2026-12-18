/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(['N/crypto', 'N/https'], (crypto, https) => {
	const execute = () => {
		// Reported: guid and secret together throw MUTUALLY_EXCLUSIVE_ARGUMENTS.
		https.createSecretKey({ guid: 'g', secret: 'custsecret_x' });
		crypto.createSecretKey({ guid: 'g', secret: 'custsecret_x' });

		// Left alone: one or the other.
		https.createSecretKey({ guid: 'g' });
		crypto.createSecretKey({ secret: 'custsecret_x' });
	};
	return { execute };
});
