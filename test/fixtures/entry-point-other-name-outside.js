// An untagged user event script. Reported: returned under its own name, but declared outside
// the define whose names give the script type.
const beforeLoad = (context) => context.type === "view";
define([], () => ({ beforeLoad }));
