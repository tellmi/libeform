// libs/core/pipeline/pipeline.js

/**
 * Canonical eForm processing pipeline.
 *
 * Responsibilities:
 * - orchestrate canonical processing stages
 * - separate load/recompute execution modes
 * - aggregate pipeline errors/warnings
 * - preserve deterministic runtime flow
 *
 * Supported modes:
 * - load
 * - recompute
 *
 * IMPORTANT:
 * Pipeline orchestration owns:
 * - execution order
 * - lifecycle control
 * - failure handling
 *
 * IMPORTANT:
 * Processing stages intentionally mutate
 * canonical runtime state.
 */

/* ==================================
   STATE CREATION
================================== */

import {
  createFormState
}
from "../state/createFormState.js";

/* ==================================
   PIPELINE STEPS
================================== */

import {
  loadStep
}
from "../load/load.eform.js";

import {
  sanitizeStep
}
from "../sanitize/sanitize.eform.js";

import {
  validateStep
}
from "../validate/validate.eform.js";

import {
  extractSchemaStep
}
from "../schema/extractSchema.eform.js";

import {
  normalizeStep
}
from "../normalize/normalize.eform.js";

import {
  computeStep
}
from "../compute/compute.eform.js";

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
   LOAD PIPELINE
================================== */

/**
 * Full ingestion pipeline.
 *
 * Used for:
 * - file loading
 * - ZIP extraction
 * - importer ingestion
 * - initial viewer load
 *
 * IMPORTANT:
 * Runtime SVG assets must already
 * exist before sanitization begins.
 *
 * Therefore:
 * - ZIP extraction
 * - runtime SVG population
 * - preview reconstruction
 *
 * occur during loadStep().
 *
 * This guarantees:
 * - sanitizeStep() sees the complete
 *   canonical SVG attack surface
 * - all imported SVG content is
 *   sanitized before validation
 * - downstream stages only process
 *   sanitized canonical runtime state
 */
const LOAD_PIPELINE = [

  ["load", loadStep],

  ["sanitize", sanitizeStep],

  ["validate", validateStep],

  ["extractSchema", extractSchemaStep],

  ["normalize", normalizeStep],

  ["compute", computeStep]
];

/* ==================================
   RECOMPUTE PIPELINE
================================== */

/**
 * Runtime recomputation pipeline.
 *
 * Used for:
 * - viewer edits
 * - field updates
 * - formula recomputation
 *
 * IMPORTANT:
 * No container loading occurs here.
 */
const RECOMPUTE_PIPELINE = [

  ["sanitize", sanitizeStep],

  ["validate", validateStep],

  ["extractSchema", extractSchemaStep],

  ["normalize", normalizeStep],

  ["compute", computeStep]
];

/* ==================================
   PUBLIC API
================================== */

/**
 * Canonical eForm processing orchestrator.
 *
 * Supports:
 *
 * 1. Load mode
 *    File/Blob → canonical state
 *
 * 2. Recompute mode
 *    canonical state → updated state
 *
 * Always returns:
 *
 * {
 *   state,
 *   ctx: {
 *     errors,
 *     warnings
 *   }
 * }
 */
export async function processEForm(
  input,
  options = {}
)
{
  const mode =

    options.mode ||

    inferMode(input);

  debugGroup(
    `[pipeline] START (${mode})`
  );

  debug(
    "[pipeline] input",
    input
  );

  /* ----------------------------------
     PIPELINE CONTEXT

     IMPORTANT:
     Pipeline diagnostics are kept
     separate from canonical runtime
     state.

     Reporters belong to distinct
     processing layers:

     - container validation
     - sanitization
     - form integrity
  ---------------------------------- */

  const ctx = {

    errors: [],

    warnings: [],

    sanitizationReporter:
      null,

    containerValidationReporter:
      null,

    formValidationReporter:
      null
  };

  /* ----------------------------------
     INITIAL STATE
  ---------------------------------- */

  let state =

    mode === "load"

      ? createFormState()

      : input;

  debug(
    "[pipeline] initial state",
    state
  );

  /* ----------------------------------
     ATTACH LOAD SOURCE
  ---------------------------------- */

  if (mode === "load")
  {
    state.source =
      input;

    debug(
      "[pipeline] attached source",
      input
    );
  }

  try
  {
    /* --------------------------------
       SELECT PIPELINE
    -------------------------------- */

    const pipeline =

      mode === "recompute"

        ? RECOMPUTE_PIPELINE

        : LOAD_PIPELINE;

    debug(
      "[pipeline] steps",
      pipeline.map(
        ([name]) => name
      )
    );

    /* --------------------------------
       EXECUTE STEPS
    -------------------------------- */

    for (const [

      name,

      step

    ] of pipeline)
    {
      debugGroup(
        `[pipeline] STEP: ${name}`
      );

      const prevState =
        state;

      debug(
        "[pipeline] state BEFORE",
        state
      );

      state =
        await step(
          state,
          ctx
        );

      debug(
        "[pipeline] state AFTER",
        state
      );

      debug(
        "[pipeline] same object",
        prevState === state
      );

      debug(
        "[pipeline] ctx.errors",
        ctx.errors
      );

      debug(
        "[pipeline] ctx.warnings",
        ctx.warnings
      );

      /* ----------------------------
         ABORT PIPELINE
      ---------------------------- */

      if (!state)
      {
        console.warn(
          `[pipeline] abort at step: ${name}`
        );

        ctx.errors.push({

          code:
            "PIPELINE_ABORT",

          step:
            name,

          message:
            `${name} step failed`
        });

        debugGroupEnd();
        debugGroupEnd();

        return {

          state: null,

          ctx
        };
      }

      debugGroupEnd();
    }

    /* --------------------------------
       SUCCESS
    -------------------------------- */

    debugGroup(
      `[pipeline] SUCCESS (${mode})`
    );

    debug(
      "[pipeline] final state",
      state
    );

    debug(
      "[pipeline] final ctx",
      ctx
    );

    debugGroupEnd();
    debugGroupEnd();

    return {

      state,

      ctx
    };
  }

  catch (err)
  {
    /* --------------------------------
       PIPELINE EXCEPTION
    -------------------------------- */

    console.error(
      `[pipeline] exception (${mode})`,
      err
    );

    ctx.errors.push({

      code:
        "PIPELINE_EXCEPTION",

      message:
        err?.message ||
        "Unexpected error"
    });

    debug(
      "[pipeline] exception context",
      ctx
    );

    debugGroupEnd();

    return {

      state: null,

      ctx
    };
  }
}

/* ==================================
   MODE DETECTION
================================== */

/**
 * Infer processing mode from input.
 */
function inferMode(
  input
)
{
  /* ----------------------------------
     LOAD MODE
  ---------------------------------- */

  if (

    input instanceof File ||

    input instanceof Blob
  )
  {
    return "load";
  }

  /* ----------------------------------
     RECOMPUTE MODE
  ---------------------------------- */

  if (
    input &&
    typeof input === "object"
  )
  {
    return "recompute";
  }

  throw new Error(
    "Unable to infer pipeline mode."
  );
}
