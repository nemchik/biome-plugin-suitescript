// An untagged library that only re-exports N/ modules is SuiteScript, as one that imports
// them is, so its build's `define` lists a module NetSuite does not have.
export * from 'N/record';
export { bogus } from 'N/bogus';
