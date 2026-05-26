// implementations/web_importer/export/csv.js

/**
 * CSV export for the web importer.
 *
 * Responsibilities:
 * - flatten imported eForms into tabular format
 * - export effective visible values
 * - include computed values
 * - preserve deterministic column ordering
 *
 * IMPORTANT:
 * CSV is a semantic export format.
 *
 * Unlike canonical .eform persistence,
 * CSV intentionally exports computed values
 * because formulas are not available in CSV.
 *
 * IMPORTANT:
 * Effective value priority:
 *
 *   computed > canonical input data
 *
 * IMPORTANT:
 * Signature data is intentionally reduced
 * to a readable placeholder.
 */

import { state } from "../state.js";
import { escapeCSV } from "../utils/csv.js";

export function exportCSV()
{
    /* ----------------------------------
       VALIDATE INPUT
    ---------------------------------- */

    if (!state.forms || state.forms.length === 0)
    {
        alert("No forms loaded.");
        return;
    }

    /* ----------------------------------
       COLLECT FIELD IDS

       Includes:
       - canonical input fields
       - computed fields
    ---------------------------------- */

    const fieldSet = new Set();

    state.forms.forEach((form) =>
    {
        Object.keys(form.data || {})
            .forEach((id) => fieldSet.add(id));

        Object.keys(form.computed || {})
            .forEach((id) => fieldSet.add(id));
    });

    /* ----------------------------------
       SORT FIELDS DETERMINISTICALLY

       Example:
       f1, f2, f10
    ---------------------------------- */

    const fields =
        Array.from(fieldSet)
            .sort((a, b) =>
            {
                const na =
                    Number(
                        a.replace(/\D+/g, "")
                    );

                const nb =
                    Number(
                        b.replace(/\D+/g, "")
                    );

                return na - nb;
            });

    const rows = [];

    /* ----------------------------------
       HEADER ROW
    ---------------------------------- */

    rows.push(["file", ...fields]);

    /* ----------------------------------
       DATA ROWS
    ---------------------------------- */

    state.forms.forEach((form) =>
    {
        const row = [form.fileName || ""];

        fields.forEach((fieldId) =>
        {
            /* ------------------------------
               EFFECTIVE VALUE RESOLUTION

               Computed values override
               canonical input data.
            ------------------------------ */

            const hasComputed =
                form.computed &&
                fieldId in form.computed;

            const value =
                hasComputed
                    ? form.computed[fieldId]
                    : form.data
                        ? form.data[fieldId]
                        : undefined;

            /* ------------------------------
               SIGNATURE PLACEHOLDER
            ------------------------------ */

            if (
                typeof value === "object" &&
                value &&
                value.type === "svg"
            )
            {
                row.push("[signature]");
            }
            else
            {
                row.push(value ?? "");
            }
        });

        rows.push(row);
    });

    /* ----------------------------------
       BUILD CSV CONTENT
    ---------------------------------- */

    const csv = rows
        .map((r) => r.map(escapeCSV).join(";"))
        .join("\n");

    downloadCSV(csv);
}

/* ==================================
   DOWNLOAD
================================== */

/**
 * Trigger CSV download in browser.
 */
function downloadCSV(content)
{
    const blob = new Blob([content], {
        type: "text/csv;charset=utf-8;"
    });

    const link = document.createElement("a");

    link.href =
        URL.createObjectURL(blob);

    link.download =
        "eform_export.csv";

    link.click();
}
