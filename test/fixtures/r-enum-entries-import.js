/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as i18n from "N/format/i18n";
import * as query from "N/query";

export const onRequest = () => {
	// Not checked, since no one list of their members is right everywhere: no name is reported.
	const unchecked = [
		i18n.Currency.NOT_A_REAL_MEMBER,
		query.Type.NOT_A_REAL_MEMBER,
	];
	// Does not exist: reported.
	return [unchecked, query.SortLocale.NOT_A_REAL_MEMBER];
};
