// Reported: the origin of a message event, however it is read.
window.addEventListener("message", (event) => {
	const { origin } = event;
	if (origin.includes("company.com")) use(event.data);
});
window.addEventListener("message", (event) => {
	const { "origin": from } = event;
	if (from.indexOf("company.com") > -1) use(event.data);
});
window.addEventListener("message", ({ "origin": from, data }) => {
	if (/company\.com/.test(from)) use(data);
});
window.addEventListener("message", (event) => {
	if (event["origin"].includes("company.com")) use(event.data);
});
window.addEventListener("message", ({ data, ...rest }) => {
	if (rest.origin.includes("company.com")) use(data);
});
// Not reported: an exact check on a quoted key, and an origin the message carries.
window.addEventListener("message", ({ "origin": from, data }) => {
	if (from === "https://company.com") use(data);
});
window.addEventListener("message", ({ origin, data }) => {
	if (origin === "https://company.com" && data.origin.includes("a")) use(data);
});
