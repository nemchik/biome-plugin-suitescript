/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// HTML built from variables that hold fixed text and are never written again: nothing is
// reported.
define([], () => {
  var image = "/images/loading.gif";
  let label = `Loading`;
  const size = "16";
  const pageInit = () => {
    const box = document.createElement("div");
    var markup = '<img src="' + image + '" width="' + size + '">';
    box.innerHTML = markup;
    box.innerHTML = '<img src="' + image + '" alt="Loading">';
    box.outerHTML = `<b>${label}</b>`;
    box.insertAdjacentHTML("beforeend", (label));
    document.write(image);
    box.innerHTML =
      "<table>" +
      "<tr>" +
      "<td>" +
      label +
      "</td>" +
      "<td>" +
      size +
      "</td>" +
      "</tr>" +
      "</table>";
    {
      const image = document.title; // another variable
      box.title = image;
    }
  };
  return { pageInit };
});
