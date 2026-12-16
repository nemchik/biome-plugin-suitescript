define(['N/crypto'], (crypto) => {
	const onRequest = () => {
		const members = [crypto.HashAlg.MD5, crypto.HashAlg.SHA1, crypto.HashAlg.SHA256];
		return [members, crypto.HashAlg.SHA3];
	};
	return { onRequest };
});
