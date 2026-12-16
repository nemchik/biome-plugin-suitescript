/**
 * @NApiVersion 1.0
 */
// A tagged 1.0 file is noOldApiVersion's.
function suitelet(request, response) {
	response.write(nlapiGetContext().getName());
}
