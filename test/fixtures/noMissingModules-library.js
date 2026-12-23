// A library that takes N/crypto's members from the global: the global has none of them.
define(['N/encode'], (encode) => {
	const { createHash, HashAlg: algorithms } = crypto;
	return {
		hash: (input) => {
			const hash = createHash({ algorithm: algorithms.SHA256 });
			hash.update({ input, inputEncoding: encode.Encoding.UTF_8 });
			return hash.digest();
		},
	};
});
