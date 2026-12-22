// A declaration of the global `require` is not the project's own. Reported.
declare function require(names: string[], ready: () => void): void;

export async function load(path: string): Promise<void> {
  await new Promise<void>((resolve) => {
    require([path], resolve);
  });
}
