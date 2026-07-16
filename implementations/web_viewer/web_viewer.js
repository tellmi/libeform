// implementations/web_viewer/web_viewer.js

/**
 * Main web viewer runtime.
 *
 * Responsibilities:
 * - load eForm containers
 * - initialize viewer runtime state
 * - coordinate rendering
 * - coordinate navigation
 * - coordinate save/export
 * - bridge UI interaction into runtime
 *
 * IMPORTANT:
 * This is implementation-level orchestration.
 *
 * Core logic remains inside:
 * - libs/core
 * - libs/runtime
 * - libs/render
 *
 * IMPORTANT:
 * Viewer runtime state is intentionally
 * long-lived and mutable.
 *
 * The viewer preserves:
 * - field registry identity
 * - DOM interaction state
 * - incremental render stability
 */

/* ==================================
   DEBUG CONFIGURATION
================================== */

/**
 * Global runtime debug switch.
 *
 * IMPORTANT:
 * Production builds may disable:
 *
 *   window.EFORM_DEBUG = false;
 */
window.EFORM_DEBUG ??= true;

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

/**
 * Conditional debug group start.
 */
function debugGroup(...args)
{
  if (window.EFORM_DEBUG)
  {
    console.group(...args);
  }
}

/**
 * Conditional debug group end.
 */
function debugGroupEnd()
{
  if (window.EFORM_DEBUG)
  {
    console.groupEnd();
  }
}

debug(
  "[viewer] module evaluated",
  performance.now()
);

/* ==================================
   CORE PIPELINE
================================== */

import {
  processEForm
}
from "../../libs/core/pipeline/pipeline.js";

/* ==================================
   REPORTER DIALOG
================================== */

import "./ui/reporterDialog.js";

/* ==================================
   RUNTIME
================================== */

import {
  createViewerState
}
from "../../libs/runtime/createViewerState.js";

import {
  commitAndRecompute as runtimeCommitAndRecompute
}
from "../../libs/runtime/commitAndRecompute.js";

import {
  renderDirtyFields
}
from "../../libs/runtime/renderDirtyFields.js";

/* ==================================
   RENDERING
================================== */

import {
  renderDocument
}
from "../../libs/render/renderDocument.js";

/* ==================================
   EXPORT
================================== */

import {
  saveViewer
}
from "./export/saveViewer.js";

/* ==================================
   VIEWER STATE
================================== */

/**
 * Singleton viewer runtime state.
 */
const viewerState =
  createViewerState();

/* ==================================
   RUNTIME FLAGS
================================== */

/**
 * Active form load identifier.
 *
 * Used for:
 * - async lifecycle stability
 * - stale interaction protection
 */
viewerState.__loadId =
  null;

/* ==================================
   PUBLIC ACCESSORS
================================== */

/**
 * Resolve active viewer state.
 */
export function getViewerState()
{
  return viewerState;
}

/* ==================================
   INTERNAL HELPERS
================================== */

/**
 * Replace canonical form state.
 */
function replaceFormState(
  newState
)
{
  if (!newState)
  {
    return;
  }

  viewerState.form =
    newState;
}

/**
 * Check whether form exists.
 */
function hasFormLoaded()
{
  return !!viewerState.form?.schema;
}

/**
 * Resolve total page count.
 */
function getPageCount()
{
  return (
    viewerState.form
      ?.layout
      ?.length || 0
  );
}

/**
 * Resolve current page index.
 */
function getCurrentPageIndex()
{
  return (
    viewerState.ui
      ?.currentPageIndex || 0
  );
}

/**
 * Reset transient UI registries.
 *
 * IMPORTANT:
 * Registries are rebuilt during render.
 */
function resetUIRegistries()
{
  viewerState.ui.fieldMap = {};
}

/* ==================================
   FULL DOCUMENT RENDER
================================== */

/**
 * Render active viewer document.
 *
 * IMPORTANT:
 * Full rerender remains available as:
 * - recovery path
 * - structural fallback
 * - future graph invalidation strategy
 */
async function rerender()
{
  if (!hasFormLoaded())
  {
    return;
  }

  debugGroup(
    "[viewer] rerender"
  );

  await renderDocument(
    viewerState,
    {
      onCommit:
        commitAndRecompute
    }
  );

  debugGroupEnd();
}

/* ==================================
   LOAD FORM
================================== */

/**
 * Load eForm container into viewer runtime.
 */
async function loadForm(
  file
)
{
  if (!file)
  {
    return;
  }

  /* ----------------------------------
     LOAD SESSION ID

     Prevents stale async interaction
     races during reloads.
  ---------------------------------- */

  viewerState.__loadId =
    crypto.randomUUID();

  debugGroup(
    "[viewer] loadForm"
  );

  try
  {
    const result =
      await processEForm(
        file,
        {
          mode: "load"
        }
      );

    if (!result)
    {
      throw new Error(
        "Pipeline returned no result."
      );
    }

    const {
      state,
      ctx
    } = result;

    /* ------------------------------
       PIPELINE WARNINGS
    ------------------------------ */

    if (ctx?.errors?.length)
    {
      console.warn(
        "[viewer] pipeline errors",
        ctx.errors
      );
    }

    /* ------------------------------
       DIAGNOSTICS

       IMPORTANT:
       Validation reports take
       precedence over sanitization.

       Rejected forms stop here.

       Sanitized forms continue
       loading after reporting.
    ------------------------------ */

    if (
      ctx?.containerValidationReporter
        ?.hasIssues?.()
    )
    {
      window.EFORM_REPORTER_UI
        ?.showReport({

          title:
            "Container Validation Report",

          fileName:
            file.name,

          report:
            ctx
              .containerValidationReporter
              .toJSON()
        });

      return;
    }

    if (
      ctx?.formValidationReporter
        ?.hasIssues?.()
    )
    {
      window.EFORM_REPORTER_UI
        ?.showReport({

          title:
            "Form Validation Report",

          fileName:
            file.name,

          report:
            ctx
              .formValidationReporter
              .toJSON()
        });

      return;
    }

    const sanitizationReport =
      ctx?.sanitizationReporter
        ?.toJSON?.();

    if (
      sanitizationReport &&
      sanitizationReport.issueCount > 0
    )
    {
      window.EFORM_REPORTER_UI
        ?.showReport({

          title:
            "Sanitization Report",

          fileName:
            file.name,

          report:
            sanitizationReport
        });
    }

    /* ------------------------------
       NO LOADABLE FORM
    ------------------------------ */

    if (!state)
    {
      return;
    }

    /* ------------------------------
       REPLACE FORM STATE
    ------------------------------ */

    replaceFormState(
      state
    );

    /* ------------------------------
       RESET RUNTIME REGISTRIES
    ------------------------------ */

    resetUIRegistries();

    /* ------------------------------
       ENSURE PAGE INDEX
    ------------------------------ */

    if (
      typeof viewerState.ui
        .currentPageIndex !==
      "number"
    )
    {
      viewerState.ui.currentPageIndex =
        0;
    }

    /* ------------------------------
       INITIAL RENDER
    ------------------------------ */

    await rerender();

    debug(
      "[viewer] load complete"
    );
  }

  catch (err)
  {
    console.error(
      "[viewer] load failed",
      err
    );

    alert(
      "Failed to load eForm.\n\n" +
      (err?.message || err)
    );
  }

  debugGroupEnd();
}

/* ==================================
   SAVE FORM
================================== */

/**
 * Save active viewer form.
 */
async function saveForm()
{
  if (!hasFormLoaded())
  {
    return;
  }

  try
  {
    debugGroup(
      "[viewer] saveForm"
    );

    /* ------------------------------
       ROUNDTRIP EXPORT OPTION
    ------------------------------ */

    const exportRoundtrip =
      document.getElementById(
        "roundtripCheckbox"
      )?.checked || false;

    await saveViewer(
      viewerState,
      {
        exportRoundtrip
      }
    );

    debug(
      "[viewer] save complete"
    );

    debugGroupEnd();
  }

  catch (err)
  {
    console.error(
      "[viewer] save failed",
      err
    );

    debugGroupEnd();
  }
}

/* ==================================
   PAGE NAVIGATION
================================== */

/**
 * Navigate to previous page.
 */
async function gotoPreviousPage()
{
  const index =
    getCurrentPageIndex();

  if (index <= 0)
  {
    return;
  }

  viewerState.ui.currentPageIndex =
    index - 1;

  await rerender();
}

/**
 * Navigate to next page.
 */
async function gotoNextPage()
{
  const index =
    getCurrentPageIndex();

  const total =
    getPageCount();

  if (index >= total - 1)
  {
    return;
  }

  viewerState.ui.currentPageIndex =
    index + 1;

  await rerender();
}

/* ==================================
   COMMIT + RECOMPUTE
================================== */

/**
 * Commit field value and update runtime.
 *
 * Responsibilities:
 * - commit canonical state
 * - recompute formulas
 * - rerender dirty fields
 */
export async function commitAndRecompute(
  fieldId,
  value
)
{
  const result =
    await runtimeCommitAndRecompute(
      viewerState,
      fieldId,
      value,
      {

        hasFormLoaded,

        /* --------------------------
           TEMPORARY FULL RERENDER
           FALLBACK
        -------------------------- */

        rerender
      }
    );

  /* ----------------------------------
     INCREMENTAL RENDER

     IMPORTANT:
     Runtime renderer updates:
     - live SVG
     - preview SVG
     - detached render targets
  ---------------------------------- */

  renderDirtyFields(
    viewerState,

    result?.dirtyFields || [
      fieldId
    ]
  );

  return result;
}

/* ==================================
   VIEWER BOOTSTRAP
================================== */

/**
 * Initialize viewer UI bindings.
 */
async function boot()
{
  const fileInput =
    document.getElementById(
      "fileInput"
    );

  const saveBtn =
    document.getElementById(
      "saveBtn"
    );

  const prevBtn =
    document.getElementById(
      "prevPageBtn"
    );

  const nextBtn =
    document.getElementById(
      "nextPageBtn"
    );

  if (!fileInput)
  {
    return;
  }

  /* ----------------------------------
     FILE LOAD
  ---------------------------------- */

  fileInput.addEventListener(
    "change",

    async (e) =>
    {
      const file =
        e.target.files?.[0];

      await loadForm(
        file
      );
    }
  );

  /* ----------------------------------
     SAVE
  ---------------------------------- */

  saveBtn?.addEventListener(
    "click",
    saveForm
  );

  /* ----------------------------------
     PAGE NAVIGATION
  ---------------------------------- */

  prevBtn?.addEventListener(
    "click",
    gotoPreviousPage
  );

  nextBtn?.addEventListener(
    "click",
    gotoNextPage
  );

  debug(
    "[viewer] boot complete"
  );
}

/* ==================================
   START VIEWER
================================== */

boot();
