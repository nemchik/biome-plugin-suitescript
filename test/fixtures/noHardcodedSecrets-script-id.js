/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(["N/https", "N/crypto"], (https, crypto) => {
  // A script id names an API Secret; it is not the secret.
  const password = "custsecret_vendor_password";
  const SECRET = 'CUSTSECRET_VENDOR';
  const options = { secret: "custsecret_vendor_key", encoding: "UTF-8" };
  options.apiKey = "custsecret_vendor_api_key";
  // The placeholder createSecureString replaces.
  const template = { clientSecret: "{custsecret_vendor_client}" };
  const execute = () => {
    const key = crypto.createSecretKey(options);
    return [password, SECRET, template, key, https];
  };
  // Reported: a key next to a script id, in the same object and in the same string.
  const mixed = { secret: "custsecret_vendor_key", apiKey: "abc123" };
  const token_secret = "abc123 {custsecret_vendor_key}";
  const consumerSecret = "custsecret_vendor_key:abc123";
  // Reported: not a script id, only the start of one.
  const pwd = "custsecret_";
  return { execute, mixed, token_secret, consumerSecret, pwd };
});
