/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// Each variable starts as fixed text, but something else can write it, or its first value
// is not fixed: every innerHTML is reported.
define([], () => {
  const pageInit = (input, list, parameter) => {
    const box = document.createElement("div");
    var assigned = "a";
    assigned = input;
    box.innerHTML = "<b>" + assigned + "</b>";
    var compound = "a";
    compound += input;
    box.innerHTML = compound;
    let logical = "";
    logical ||= input;
    box.innerHTML = logical;
    let counted = "1";
    counted++;
    box.innerHTML = counted;
    let inArray = "a";
    [inArray] = input;
    box.innerHTML = inArray;
    let inObject = "a";
    ({ inObject } = input);
    box.innerHTML = inObject;
    let renamed = "a";
    ({ value: renamed = "b" } = input);
    box.innerHTML = renamed;
    let rest = "a";
    [...rest] = input;
    box.innerHTML = rest;
    let ofLoop = "a";
    for (ofLoop of list) box.innerHTML = ofLoop;
    let inLoop = "a";
    for (inLoop in list) box.innerHTML = inLoop;
    let later = "a";
    const change = () => {
      later = input;
    };
    change();
    box.innerHTML = `<b>${later}</b>`;
    var twice = "a";
    var twice = input;
    box.innerHTML = twice;
    var inBlock = "a";
    if (input) {
      var inBlock = input;
    }
    box.innerHTML = inBlock;
    var loopVar = "a";
    for (var loopVar of list) box.innerHTML = loopVar;
    var unpacked = "a";
    var { unpacked } = input;
    box.innerHTML = unpacked;
    box.innerHTML = parameter;
    var parameter = "a";
    var first = input;
    box.innerHTML = "<b>" + first + "</b>";
    let empty;
    box.innerHTML = empty;
    let partly = "<b>" + input;
    box.innerHTML = partly;
    let through = partly;
    box.innerHTML = through;
  };
  return { pageInit };
});
