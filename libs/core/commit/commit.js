// libs/core/commit/commit.js

/**
 * Canonical runtime commit pipeline.
 *
 * Responsibilities:
 * - validate incoming values
 * - mutate canonical form state
 * - recompute derived values
 * - preserve runtime object identity
 *
 * IMPORTANT:
 * Canonical document state lives ONLY in:
 *
 *   viewerState.form
 *
 * NEVER fallback to:
 * - viewerState.data
 * - viewerState.schema
 * - viewerState.computed
 *
 * IMPORTANT:
 * Canonical schema format:
 *
 *   schema.fields[fieldId]
 *
 * NEVER:
 * - schema.fields.find(...)
 * - array-based schema assumptions
 */

/* ==================================
   VALIDATION
================================== */

import {
  validateField
}
from "../../../implementations/web_viewer/editor/validation.js";

/* ==================================
   COMPUTE PIPELINE
================================== */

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
   COMMIT
================================== */

/**
 * Commit canonical field value.
 */
export async function commit(
  viewerState,
  fieldId,
  newValue
)
{
  /* ----------------------------------
     DEBUG DEPTH TRACKING
  ---------------------------------- */

  globalThis.__commitDepth =
    (globalThis.__commitDepth || 0) + 1;

  debugGroup(
    "[core/commit]"
  );

  debug({

    depth:
      globalThis.__commitDepth,

    fieldId,

    newValue,

    loadId:
      viewerState.__loadId
  });

  /* ----------------------------------
     OPTIONAL TRACE
  ---------------------------------- */

  if (window.EFORM_DEBUG)
  {
    console.trace(
      "[commit] trace"
    );
  }

  try
  {
    /* --------------------------------
       CANONICAL FORM STATE
    -------------------------------- */

    const form =
      viewerState.form;

    if (!form)
    {
      console.warn(
        "[core/commit] missing form state"
      );

      return {

        valid: false,

        error:
          "Missing form state"
      };
    }

    /* --------------------------------
       SCHEMA
    -------------------------------- */

    const schema =
      form.schema;

    if (!schema)
    {
      console.warn(
        "[core/commit] missing schema"
      );

      return {

        valid: false,

        error:
          "Missing schema"
      };
    }

    /* --------------------------------
       FIELD MAP
    -------------------------------- */

    const fields =
      schema.fields;

    if (!fields)
    {
      console.warn(
        "[core/commit] missing fields map"
      );

      return {

        valid: false,

        error:
          "Missing fields map"
      };
    }

    /* --------------------------------
       FIELD LOOKUP

       IMPORTANT:
       Canonical O(1) lookup.
    -------------------------------- */

    const field =
      fields[fieldId];

    if (!field)
    {
      console.warn(
        "[core/commit] unknown field",
        fieldId
      );

      return {

        valid: false,

        error:
          "Unknown field"
      };
    }

    /* --------------------------------
       VALIDATION
    -------------------------------- */

    const result =
      validateField(
        field,
        newValue
      );

    /* --------------------------------
       VALIDATION WARNING

       IMPORTANT:
       Validation warnings currently
       remain non-blocking.

       Runtime still commits value.
    -------------------------------- */

    if (!result.valid)
    {
      console.warn(
        "[core/commit] validation warning",
        result.error
      );
    }

    /* --------------------------------
       ENSURE CANONICAL DATA
    -------------------------------- */

    if (!form.data)
    {
      form.data = {};
    }

    /* --------------------------------
       STORE CANONICAL VALUE
    -------------------------------- */

    form.data[fieldId] =
      newValue;

    /* --------------------------------
       RECOMPUTE DERIVED STATE

       IMPORTANT:
       computeStep mutates:
       - form.computed
       - derived runtime state

       while preserving:
       - object identity
    -------------------------------- */

    computeStep(form);

    debug(
      "[core/commit] saved",
      fieldId,
      form.data[fieldId]
    );

    return {

      valid:
        result.valid,

      warning:
        result.error || null
    };
  }

  finally
  {
    globalThis.__commitDepth--;

    debugGroupEnd();
  }
}
