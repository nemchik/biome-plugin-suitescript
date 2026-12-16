/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/crypto/random"], (random) => {
  // Reported: the OWASP skill's bad example, a random string.
  function generateToken() {
    return Math.random().toString(36).substring(2);
  }
  // Reported: a number named like an id.
  const newRequestId = () => Math.floor(Math.random() * 1e9);
  const onRequest = (context) => {
    // Reported: interpolated into a string.
    const label = `run-${Math.random()}`;
    // Reported: a property named like a secret.
    const session = { csrfToken: Math.floor(Math.random() * 1e6) };

    // Not reported: sampling, as in the SAFE guide's timing appendix.
    if (Math.random() < 0.01) {
      context.response.write(label);
    }
    // Not reported: a random pick with no token-like name.
    const colors = ["red", "blue"];
    const color = colors[Math.floor(Math.random() * colors.length)];
    // Not reported: the secure replacement.
    const nonce = random.generateUUID();
    return [generateToken(), newRequestId(), session, color, nonce];
  };
  return { onRequest };
});
