// implementations/web_importer/web_importer.js

/**
 * Web importer entry point.
 *
 * Responsibilities:
 * - ingest .eform files
 * - execute canonical pipeline
 * - render importer table
 * - manage preview synchronization
 * - support CSV export
 * - support roundtrip validation
 *
 * IMPORTANT:
 * This implementation is a proof-of-concept
 * frontend built on top of libeform.
 *
 * IMPORTANT:
 * Imported forms are processed exclusively
 * through the canonical core pipeline.
 */

import { state, resetState } from "./state.js";
import { processEForm } from "../../libs/core/pipeline/pipeline.js";
import { renderTable } from "./ui/table.js";
import { clearPreview } from "./ui/preview.js";
import { exportCSV } from "./export/csv.js";
import "./ui/reporterDialog.js";

/* ==================================
   DEBUG CONFIGURATION
================================== */

/**
 * Global importer debug switch.
 *
 * IMPORTANT:
 * Debug logging remains available for:
 * - pipeline diagnostics
 * - import troubleshooting
 * - roundtrip analysis
 *
 * Disable for production usage.
 */
window.EFORM_DEBUG = true;

/**
 * Conditional debug logger.
 */
function debug(...args)
{
    if (window.EFORM_DEBUG)
    {
        console.log(...args);
    }
}

/* ==================================
   DOM REFERENCES
================================== */

const dropzone =
    document.getElementById("dropzone");

const fileInput =
    document.getElementById("fileInput");

const table =
    document.getElementById("resultTable");

const thead =
    table.querySelector("thead");

const tbody =
    table.querySelector("tbody");

const exportBtn =
    document.getElementById("exportCSV");

/**
 * File explorer container.
 *
 * IMPORTANT:
 * The explorer may contain:
 * - canonical ZIP entries
 * - virtual runtime artifacts
 *
 * Virtual artifacts are intentionally:
 * - transient
 * - importer-generated
 * - not persisted into exported eForms
 */
const fileExplorer =
    document.getElementById("fileExplorer");

/* ==================================
   ACTIVE FORM STATE
================================== */

/**
 * Currently selected form.
 *
 * Used for:
 * - roundtrip validation
 * - importer inspection
 */
let activeForm = null;

/* ==================================
   EVENT REGISTRATION
================================== */

/* ----------------------------------
   CSV EXPORT
---------------------------------- */

exportBtn?.addEventListener(
    "click",
    exportCSV
);

/* ----------------------------------
   DRAG & DROP
---------------------------------- */

dropzone.addEventListener(
    "dragover",
    (e) =>
{
    e.preventDefault();

    dropzone.classList
        .add("dragover");
});

dropzone.addEventListener(
    "dragleave",
    () =>
{
    dropzone.classList
        .remove("dragover");
});

dropzone.addEventListener(
    "drop",
    async (e) =>
{
    e.preventDefault();

    dropzone.classList
        .remove("dragover");

    const files =
        Array.from(
            e.dataTransfer.files
        );

    await processFiles(files);
});

/* ----------------------------------
   FILE INPUT
---------------------------------- */

fileInput.addEventListener(
    "change",
    async (e) =>
{
    const files =
        Array.from(
            e.target.files
        );

    await processFiles(files);
});

/* ==================================
   VIRTUAL RUNTIME ARTIFACTS
================================== */

/**
 * Inject canonical virtual runtime
 * sanitization report into explorer.
 *
 * IMPORTANT:
 * This artifact is:
 * - generated dynamically
 * - not part of ZIP payload
 * - not persisted into exports
 * - discarded after shutdown
 *
 * IMPORTANT:
 * The explorer itself is rerendered
 * elsewhere whenever:
 * - rows are selected
 * - previews change
 * - forms switch
 *
 * Therefore this helper must:
 * - NEVER run globally
 * - NEVER inject before a form is selected
 * - ALWAYS belong to the currently
 *   selected form only
 */
function injectSanitizationReport(
    report
)
{
    if (!fileExplorer)
    {
        return;
    }

    /**
     * IMPORTANT:
     * Wait until canonical explorer
     * rendering completed.
     *
     * The importer rebuilds explorer
     * contents asynchronously after
     * row selection.
     */
    queueMicrotask(
        () =>
    {
        /**
         * Prevent duplicate runtime artifacts.
         *
         * IMPORTANT:
         * Remove ONLY the virtual artifact.
         * Preserve ALL canonical explorer
         * entries rendered elsewhere.
         */
        const existing =
            fileExplorer.querySelector(
                ".virtualSanitizationReport"
            );

        if (existing)
        {
            existing.remove();
        }

        const file =
            document.createElement("div");

        file.className =
            "file virtualFile virtualSanitizationReport";

        file.textContent =
            "sanitization_report.json";

        /**
         * Open runtime diagnostics dialog.
         */
        file.addEventListener(
            "click",
            () =>
        {
            window
                .EFORM_REPORTER_UI
                ?.showReport({

                    title:
                        "Sanitization Report",

                    fileName:
                        "sanitization_report.json",

                    report,

                    exportFileName:
                        "sanitization_report.json"
                });
        });

        /**
         * IMPORTANT:
         * The explorer renderer rebuilds
         * canonical ZIP entries first.
         *
         * Therefore the runtime artifact
         * must be appended AFTER the real
         * extracted files exist.
         *
         * This guarantees:
         * - ctx.files remain visible
         * - the runtime artifact appears
         *   together with extracted files
         * - multi-form switching behaves
         *   deterministically
         */
        fileExplorer.appendChild(file);

        /**
         * Force overflow recalculation.
         */
        fileExplorer.scrollTop =
            fileExplorer.scrollTop;
    });
}

/* ==================================
   FILE PROCESSING
================================== */

/**
 * Process imported .eform files.
 *
 * IMPORTANT:
 * All ingestion passes through:
 *
 *   processEForm()
 *
 * from the canonical core pipeline.
 */
async function processFiles(files)
{
    resetState();

    const results = [];

    for (const file of files)
    {
        try
        {
            const result =
                await processEForm(file);

            /* --------------------------
               PIPELINE FAILURE
            -------------------------- */

            if (!result)
            {
                console.error(
                    "Pipeline failed:",
                    file.name,
                    "no result"
                );

                continue;
            }

            const {
                state: form,
                ctx
            } = result;

            /* --------------------------
               IMPORT ERRORS
            -------------------------- */

            if (ctx.errors.length > 0)
            {
                console.error(
                    "Import failed:",
                    file.name,
                    ctx.errors
                );

                console.log(
                    "containerValidationReporter:",
                    ctx.containerValidationReporter
                );

                window
                    .EFORM_REPORTER_UI
                    ?.showReport({

                        title:
                            "Container Validation Report",

                        fileName:
                            file.name,

                        report:
                            ctx
                                .containerValidationReporter
                                ?.toJSON(),

                        exportFileName:
                            "container_validation_report.json"
                    });

                continue;
            }

            /* --------------------------
               FORM VALIDATION ERRORS
            -------------------------- */

            if (
                ctx.formValidationReporter?.hasIssues()
            )
            {
                window
                    .EFORM_REPORTER_UI
                    ?.showReport({

                        title:
                            "Form Validation Report",

                        fileName:
                            file.name,

                        report:
                            ctx
                                .formValidationReporter
                                .toJSON(),

                        exportFileName:
                            "form_validation_report.json"
                    });

                continue;
            }

            /* --------------------------
               CANONICAL SANITIZATION REPORT

               IMPORTANT:
               Reports always exist.

               Even fully clean imports
               intentionally produce
               deterministic diagnostics.
            -------------------------- */

            const sanitizationReport =
                ctx.sanitizationReporter
                    ?.toJSON?.()

                ||

                {
                    reportVersion: 1,

                    status: "clean",

                    message:
                        "No invalid elements found. Nothing to sanitize!",

                    issueCount: 0,

                    issues: []
                };

            /* --------------------------
               STORE IMPORT RESULT

               IMPORTANT:
               rawData preserves imported
               persistence state for
               roundtrip validation.
            -------------------------- */

            results.push({

                ...form,

                sanitizationReport,

                rawData:
                    structuredClone(
                        form.data
                    )
            });

            debug(
                "Imported form:",
                file.name
            );
        }

        catch (e)
        {
            console.error(
                "Pipeline execution failed:",
                file.name,
                e
            );

            window
                .EFORM_REPORTER_UI
                ?.showReport({

                    title:
                        "Importer Error",

                    fileName:
                        file.name,

                    report:
                        {
                            reportVersion: 1,

                            status:
                                "error",

                            issueCount: 1,

                            issues:
                            [
                                {
                                    severity:
                                        "critical",

                                    category:
                                        "pipeline-error",

                                    file:
                                        file.name,

                                    message:
                                        e?.message ||
                                        "Unexpected import failure"
                                }
                            ]
                        },

                    exportFileName:
                        "import_error_report.json"
                });
        }
    }

    /* ----------------------------------
       STORE IMPORT RESULTS
    ---------------------------------- */

    state.forms = results;

    /* ----------------------------------
       RENDER IMPORT TABLE
    ---------------------------------- */

    renderTable(
        thead,
        tbody,
        (form) =>
    {
        activeForm = form;

        /**
         * IMPORTANT:
         * The preview/explorer rerender
         * occurs during row selection.
         *
         * Therefore the virtual runtime
         * artifact must be reinjected
         * AFTER canonical explorer files
         * finished rendering.
         *
         * IMPORTANT:
         * The report belongs ONLY to the
         * currently selected form.
         *
         * IMPORTANT:
         * A second microtask is required
         * because the explorer renderer
         * itself performs async DOM work.
         *
         * Without this additional deferral,
         * the explorer finishes AFTER the
         * report injection and overwrites it.
         */
        queueMicrotask(
            () =>
        {
            queueMicrotask(
                () =>
            {
                injectSanitizationReport(
                    form.sanitizationReport
                );
            });
        });

        debug(
            "Active form selected:",
            activeForm
        );
    });

    /* ----------------------------------
       RESET PREVIEW
    ---------------------------------- */

    clearPreview();
}

/* ==================================
   ROUNDTRIP VALIDATION
================================== */

/**
 * Deep structural equality.
 */
function deepEqual(a, b)
{
    if (typeof a !== typeof b)
    {
        return false;
    }

    if (Array.isArray(a))
    {
        if (
            !Array.isArray(b) ||
            a.length !== b.length
        )
        {
            return false;
        }

        return a.every((v, i) =>
            deepEqual(v, b[i])
        );
    }

    if (
        typeof a === "object" &&
        a !== null
    )
    {
        const keysA =
            Object.keys(a);

        const keysB =
            Object.keys(b);

        if (
            keysA.length !== keysB.length
        )
        {
            return false;
        }

        return keysA.every((k) =>
            deepEqual(a[k], b[k])
        );
    }

    return a === b;
}

/**
 * Find first structural difference.
 */
function findDiff(
    a,
    b,
    path = ""
)
{
    if (typeof a !== typeof b)
    {
        return `Type mismatch at ${path}`;
    }

    if (Array.isArray(a))
    {
        if (a.length !== b.length)
        {
            return `Array length mismatch at ${path}`;
        }

        for (let i = 0; i < a.length; i++)
        {
            const d =
                findDiff(
                    a[i],
                    b[i],
                    `${path}[${i}]`
                );

            if (d)
            {
                return d;
            }
        }

        return null;
    }

    if (
        typeof a === "object" &&
        a !== null
    )
    {
        for (const k of Object.keys(a))
        {
            if (!(k in b))
            {
                return `Missing key ${path}.${k}`;
            }

            const d =
                findDiff(
                    a[k],
                    b[k],
                    `${path}.${k}`
                );

            if (d)
            {
                return d;
            }
        }

        return null;
    }

    if (a !== b)
    {
        return `Value mismatch at ${path}: ${a} != ${b}`;
    }

    return null;
}

/**
 * Validate importer roundtrip integrity.
 *
 * Compares:
 * - external JSON
 * - canonical imported persistence data
 */
async function runComparison()
{
    const fileInput =
        document.getElementById(
            "compareFile"
        );

    const output =
        document.getElementById(
            "compareOutput"
        );

    const file =
        fileInput?.files?.[0];

    const fileName =
        file?.name ||
        "unknown file";

    /* ----------------------------------
       VALIDATE INPUT
    ---------------------------------- */

    if (!file)
    {
        output.textContent =
            "Please upload data_saved.json";

        return;
    }

    let savedData;

    /* ----------------------------------
       READ JSON FILE
    ---------------------------------- */

    try
    {
        const text =
            await file.text();

        savedData =
            JSON.parse(text);
    }

    catch (e)
    {
        output.textContent =
            "Invalid JSON file";

        return;
    }

    /* ----------------------------------
       VALIDATE ACTIVE FORM
    ---------------------------------- */

    if (!activeForm)
    {
        output.textContent =
            "Please select a row first";

        return;
    }

    const importedData =
        activeForm.rawData;

    if (!importedData)
    {
        output.textContent =
            "No data found in form";

        return;
    }

    /* ----------------------------------
       COMPARE STRUCTURES
    ---------------------------------- */

    const equal =
        deepEqual(
            savedData,
            importedData
        );

    if (equal)
    {
        output.textContent =
            `The uploaded file "${fileName}" is structurally and semantically identical to the data.json contained in the eForm container.`;
    }

    else
    {
        const diff =
            findDiff(
                savedData,
                importedData
            );

        output.textContent =
            "FAIL: " +
            (diff || "Unknown difference");
    }
}

/* ==================================
   ROUNDTRIP EVENT
================================== */

document
    .getElementById("compareBtn")
    ?.addEventListener(
        "click",
        runComparison
    );
