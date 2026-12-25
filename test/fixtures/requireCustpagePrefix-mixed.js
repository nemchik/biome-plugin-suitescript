// Reported: entry points of two script types leave the type unknown.
define([], () => ({
  beforeLoad: (context) => context.form.addField({ id: "foo", type: "text", label: "Foo" }),
  onRequest: (context) => context.response.write({ output: "a" }),
}));
