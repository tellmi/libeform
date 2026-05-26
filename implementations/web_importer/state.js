// implementations/web_importer/state.js

/**
 * Canonical importer UI state.
 *
 * Responsibilities:
 * - store processed forms
 * - store aggregated field identifiers
 * - track active UI selection
 *
 * IMPORTANT:
 * This state is implementation-local.
 *
 * It is intentionally separated from:
 * - core runtime state
 * - canonical eForm state
 * - pipeline state
 *
 * The importer only references processed
 * pipeline output objects.
 */

/**
 * Shared importer state container.
 */
export const state = {

    /* ----------------------------------
       PROCESSED FORMS

       Canonical pipeline results used by:
       - table rendering
       - preview rendering
       - CSV export
       - file explorer
    ---------------------------------- */

    forms: [],

    /* ----------------------------------
       AGGREGATED FIELD IDS

       Used for:
       - table column generation
       - CSV export ordering
    ---------------------------------- */

    allFieldIds:
        new Set(),

    /* ----------------------------------
       ACTIVE ROW SELECTION

       Stores selected DOM row element.
    ---------------------------------- */

    selectedRow:
        null
};

/**
 * Reset importer UI state.
 *
 * IMPORTANT:
 * Does not affect:
 * - pipeline internals
 * - canonical eForm state
 * - imported files
 */
export function resetState()
{
    /* ----------------------------------
       RESET PROCESSED FORMS
    ---------------------------------- */

    state.forms = [];

    /* ----------------------------------
       RESET FIELD REGISTRY
    ---------------------------------- */

    state.allFieldIds =
        new Set();

    /* ----------------------------------
       RESET ACTIVE SELECTION
    ---------------------------------- */

    state.selectedRow =
        null;
}
