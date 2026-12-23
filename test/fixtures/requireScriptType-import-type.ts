// An `import type` from N/ still shows that an ES module is SuiteScript, so the missing tag is reported (#272).
import type { EntryPoints } from 'N/types';

export const onRequest = (context: EntryPoints.Suitelet.onRequestContext) =>
	context.response.write('ok');
