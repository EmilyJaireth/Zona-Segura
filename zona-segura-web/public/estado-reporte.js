// estado-reporte.js
//
// Helpers for report statuses ("Pendiente", "En atención", "Resuelto").
// Plain functions with no Firebase or DOM dependency, so they can be
// imported by the pages (as an ES module) and by the unit tests in
// ../tests/estado-reporte.test.js.

// Statuses a report can have, as stored in Firestore.
export const ESTADOS_REPORTE = ["Pendiente", "En atención", "Resuelto"];


// Badge CSS class for each status (.table-status.<class> in mis-reportes.html).
// Before this mapping every row used "pending", so "En atención" and
// "Resuelto" also showed in yellow.
const STATUS_CLASSES = {
    "Pendiente": "pending",
    "En atención": "atencion",
    "Resuelto": "resuelto"
};

export function getStatusClass(status) {
    return STATUS_CLASSES[status] || "pending";
}


// Value of the matching <option> in #myStatusFilter (mis-reportes.html).
// The filter used to compare status.toLowerCase(), and "en atención"
// never matched "atencion" (accent and the word "en").
const STATUS_FILTER_VALUES = {
    "Pendiente": "pendiente",
    "En atención": "atencion",
    "Resuelto": "resuelto"
};

export function getStatusFilterValue(status) {
    return STATUS_FILTER_VALUES[status] || status.toLowerCase();
}
