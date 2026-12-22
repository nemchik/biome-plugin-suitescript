define(["N/file"], (file) => {
  const names = ["main.js", "vendor.js"];
  return { names, file };
});
define(() => {
  const names = ["main.js"];
  return { names };
});
define({ names: ["main.js"] });
define(["./helper.js", "N/file", "./other.js"], (helper, file, other) => {
  const names = ["main.js"];
  return { names, helper, file, other };
});
define("named", ["./helper.js"], (helper) => {
  const names = ["main.js"];
  return { names, helper };
});
