/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Type-only imports never load N/types. A plain import in a .ts file is left to
// Biome's useImportType, which turns it into `import type`.
import type { EntryPoints } from 'N/types';
import { type EntryPoints as Points } from 'N/types';
import types from 'N/types';

export const onRequest = (
	context: EntryPoints.Suitelet.onRequestContext | Points.Suitelet.onRequestContext,
	other: types.EntryPoints.Suitelet.onRequestContext,
) => context ?? other;
