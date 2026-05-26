// implementations/web_importer/ui/table.js

/**
 * Table renderer for imported eForms.
 *
 * Responsibilities:
 * - render imported form overview
 * - aggregate visible field columns
 * - expose effective visible values
 * - synchronize row selection
 *
 * IMPORTANT:
 * Table rendering is semantic.
 *
 * Visible values follow runtime priority:
 *
 *   computed > canonical input data
 *
 * IMPORTANT:
 * The table intentionally includes:
 * - canonical input fields
 * - computed fields
 *
 * This mirrors visible document state.
 */

import { state } from "../state.js";
import { selectRow } from "./preview.js";
import { th, td, el } from "../utils/dom.js";

/**
 * Render importer result table.
 */
export function renderTable(
    thead,
    tbody,
    onSelect
)
{
    /* ----------------------------------
       RESET TABLE
    ---------------------------------- */

    thead.innerHTML = "";
    tbody.innerHTML = "";

    /* ----------------------------------
       COLLECT FIELD IDS

       Includes:
       - canonical input fields
       - computed fields
    ---------------------------------- */

    state.allFieldIds =
        new Set();

    (state.forms || [])
        .forEach((form) =>
    {
        Object.keys(form.data || {})
            .forEach((key) =>
            {
                state.allFieldIds.add(key);
            });

        Object.keys(form.computed || {})
            .forEach((key) =>
            {
                state.allFieldIds.add(key);
            });
    });

    /* ----------------------------------
       SORT FIELD IDS DETERMINISTICALLY

       Example:
       f1, f2, f10
    ---------------------------------- */

    const fields =
        Array.from(state.allFieldIds)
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

    /* ----------------------------------
       BUILD HEADER
    ---------------------------------- */

    const headerRow =
        el("tr");

    headerRow.appendChild(
        th("File")
    );

    fields.forEach((fieldId) =>
    {
        headerRow.appendChild(
            th(fieldId)
        );
    });

    thead.appendChild(headerRow);

    /* ----------------------------------
       BUILD DATA ROWS
    ---------------------------------- */

    (state.forms || [])
        .forEach((form) =>
    {
        const row =
            el("tr");

        /* ------------------------------
           ROW SELECTION
        ------------------------------ */

        row.addEventListener(
            "click",
            () =>
        {
            selectRow(
                row,
                form
            );

            if (onSelect)
            {
                onSelect(form);
            }
        });

        /* ------------------------------
           FILE NAME COLUMN
        ------------------------------ */

        row.appendChild(
            td(form.fileName || "")
        );

        /* ------------------------------
           FIELD VALUE COLUMNS
        ------------------------------ */

        fields.forEach((id) =>
        {
            /* --------------------------
               EFFECTIVE VALUE

               Computed values override
               canonical input data.
            -------------------------- */

            const hasComputed =
                form.computed &&
                id in form.computed;

            const value =
                hasComputed
                    ? form.computed[id]
                    : form.data
                        ? form.data[id]
                        : undefined;

            let text = "";

            /* --------------------------
               SIGNATURE PLACEHOLDER
            -------------------------- */

            if (
                typeof value === "object" &&
                value &&
                value.type === "svg"
            )
            {
                text = "[signature]";
            }
            else
            {
                text = value ?? "";
            }

            row.appendChild(
                td(text)
            );
        });

        tbody.appendChild(row);
    });
}
