/**
 * @NApiVersion 2.1
 */
define([], () => {
  // The value goes where the member is called, not into the variable that holds the class.
  const TokenStore = class {
    delay() {
      return Math.random() * 1000;
    }
    get jitter() {
      return Math.random();
    }
  };
  const sessionOptions = {
    get jitter() {
      return Math.random();
    },
  };
  const token = Math.random(); // reported by noInsecureRandom
  return { sessionOptions, token, TokenStore };
});
