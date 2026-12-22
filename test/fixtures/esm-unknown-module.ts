// ES matrix (#271): in TypeScript a made-up N/ module with bindings stays with
// noUnknownModules (a compiler may drop it); a side-effect import is a dependency.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as bogus from 'N/bogus';
import 'N/bogusToo';

export const onRequest = () => bogus;
