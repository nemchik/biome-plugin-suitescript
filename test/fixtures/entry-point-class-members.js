/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["N/record"], (record) => {
  // Left alone: what a class member or an accessor returns is not the module's object, so
  // the script calls these itself, with both arguments.
  const fromMethod = (type, values) => record.create({ defaultValues: values, type });
  const fromStatic = (type, values) => record.create({ defaultValues: values, type });
  const fromConstructor = (type, values) => record.create({ defaultValues: values, type });
  const fromClassGetter = (type, values) => record.create({ defaultValues: values, type });
  const fromClassSetter = (type, values) => record.create({ defaultValues: values, type });
  const fromObjectGetter = (type, values) => record.create({ defaultValues: values, type });
  const fromObjectSetter = (type, values) => record.create({ defaultValues: values, type });

  class Router {
    constructor() {
      return { put: fromConstructor };
    }
    routes() {
      return { post: fromMethod };
    }
    static routes() {
      return { post: fromStatic };
    }
    get all() {
      return { delete: fromClassGetter };
    }
    set all(_value) {
      return { delete: fromClassSetter };
    }
    size(type) {
      // Left alone: a local function that has an entry point's name.
      const get = (name, values) => [name, values];
      return get(type).length;
    }
  }
  const router = {
    get all() {
      return { delete: fromObjectGetter };
    },
    set all(_value) {
      return { delete: fromObjectSetter };
    },
  };

  const post = (body) => new Router().routes()[body.action](body.type, body.values);
  const put = (body) => Router.routes().post(body.type, router.all);
  // Reported: the module returns it.
  const doGet = (request, response) => response || request.id;
  return { get: doGet, post, put };
});
