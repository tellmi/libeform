// libs/core/load/load.eform.js

/**
 * Canonical eForm loader.
 *
 * Responsibilities:
 * - interpret ZIP container structure
 * - load required resources
 * - load optional resources
 * - mutate canonical runtime state
 *
 * IMPORTANT:
 * Pipeline orchestration owns:
 * - ingestion mode
 * - lifecycle sequencing
 * - error aggregation
 *
 * IMPORTANT:
 * loadStep receives canonical runtime state,
 * NOT a raw File directly.
 */

/* ==================================
   FILE LOADING
================================== */

import {
  loadFile
}
from "./load_file.js";

/* ==================================
   ZIP ACCESS
================================== */

import {

  readJSON,

  readText,

  listFiles

}
from "../container/zip.js";

/* ==================================
   PREVIEW
================================== */

import {
  loadPreviewSVG
}
from "./load_preview.js";

/* ==================================
   RESOURCE HELPERS
================================== */

import {

  loadJSON,

  loadOptionalJSON,

  loadTextArray

}
from "./load_resources.js";

/* ==================================
   DEBUG CONFIGURATION
================================== */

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

/* ==================================
   LOAD STEP
================================== */

/**
 * Load canonical eForm state.
 */
export async function loadStep(
  state,
  ctx
)
{
  debugGroup(
    "[loadStep]"
  );

  try
  {
    /* ----------------------------------
       LOAD SOURCE
    ---------------------------------- */

    const source =
      state?.source;

    if (!source)
    {
      ctx.errors.push({

        code:
          "LOAD_SOURCE_MISSING",

        message:
          "Missing load source."
      });

      debugGroupEnd();

      return null;
    }

    /* ----------------------------------
       LOAD CONTAINER
    ---------------------------------- */

    const base =
      await loadFile(
        source
      );

    const { zip } = base;

    debug(
      "[loadStep] ZIP loaded"
    );

    /* ----------------------------------
       PREVIEW SVG (OPTIONAL)
    ---------------------------------- */

    let previewSVG = "";

    try
    {
      const previewText =
        await readText(
          zip,
          "preview.svg"
        );

      previewSVG =
        loadPreviewSVG(
          previewText
        );
    }

    catch
    {
      /* optional resource */
    }

    /* ----------------------------------
       MANIFEST (REQUIRED)
    ---------------------------------- */

    const manifest =
      await readJSON(
        zip,
        "manifest.json"
      );

    if (!manifest)
    {
      ctx.errors.push({

        code:
          "MANIFEST_MISSING",

        message:
          "manifest.json not found"
      });

      debugGroupEnd();

      return null;
    }

    debug(
      "[loadStep] manifest",
      manifest
    );

    /* ----------------------------------
       SCHEMA (REQUIRED)
    ---------------------------------- */

    const schema =
      await loadJSON(

        zip,

        manifest.schema,

        ctx.errors,

        "SCHEMA_MISSING"
      );

    if (!schema)
    {
      debugGroupEnd();

      return null;
    }

    /* ----------------------------------
       DATA (REQUIRED)
    ---------------------------------- */

    const data =
      await loadJSON(

        zip,

        manifest.data,

        ctx.errors,

        "DATA_MISSING"
      );

    if (!data)
    {
      debugGroupEnd();

      return null;
    }

    /* ----------------------------------
       FORMULAS (OPTIONAL)
    ---------------------------------- */

    const formulas =

      await loadOptionalJSON(
        zip,
        manifest.formulas
      ) ||

      {};

    /* ----------------------------------
       LAYOUT (OPTIONAL)
    ---------------------------------- */

    const layout =
      await loadTextArray(
        zip,
        manifest.layout
      );

    /* ----------------------------------
       PREVIEW FALLBACK

       IMPORTANT:
       First layout page becomes preview
       when preview.svg is missing.
    ---------------------------------- */

    if (

      !previewSVG &&

      layout.length > 0
    )
    {
      previewSVG =
        layout[0];
    }

    /* ----------------------------------
       FILE LIST
    ---------------------------------- */

    const files =
      listFiles(zip);

    /* ----------------------------------
       MUTATE CANONICAL STATE

       IMPORTANT:
       State mutation is intentional.
    ---------------------------------- */

    state.source =
      source;

    state.zip =
      base.zip ?? null;

    state.fileName =
      base.fileName ?? null;

    state.previewSVG =
      previewSVG;

    state.manifest =
      manifest;

    state.schema =
      schema;

    state.data =
      data;

    state.formulas =
      formulas;

    state.layout =
      layout;

    state.files =
      files;

    /* ----------------------------------
       DEBUG OUTPUT
    ---------------------------------- */

    debug(
      "[loaded schema fields]",
      structuredClone(
        state.schema?.fields
      )
    );

    debug(
      "[loaded schema]",
      structuredClone(schema)
    );

    debug(
      "[loadStep] completed",
      {

        fileName:
          state.fileName,

        files:
          state.files?.length
      }
    );

    debugGroupEnd();

    return state;
  }

    catch (err)
    {
      /* ------------------------------
         CONTAINER VALIDATION REPORTER
      ------------------------------ */

      if (
        err?.reporter
      )
      {
        ctx.containerValidationReporter =
          err.reporter;
      }

      /* ------------------------------
         LOAD ERROR
      ------------------------------ */

      ctx.errors.push({

        code:
          "LOAD_FAILED",

        message:
          err?.message ||
          "Failed to load eForm"
      });

      console.error(
        "[loadStep] failed",
        err
      );

      debugGroupEnd();

      return null;
    }
}
