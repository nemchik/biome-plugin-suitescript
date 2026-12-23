// `export *` hides names, so what the file exports is unknown and implies no script type,
// as with a define whose returned names cannot be read (#352).
import "N/runtime";
export const onRequest = () => {};
export * from "./impl";
