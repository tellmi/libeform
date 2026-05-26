// libs/core/normalize/normalize.eform.js

/**
 * Canonical normalization stage.
 *
 * Responsibilities:
 * - enforce canonical runtime structure
 * - remove unknown fields
 * - normalize field value types
 * - materialize deterministic runtime state
 * - guarantee predictable state shape
 *
 * IMPORTANT:
 * Normalization order:
 * - AFTER sanitize
 * - BEFORE compute
 *
 * IMPORTANT:
 * This stage intentionally mutates canonical state.
 *
 * IMPORTANT:
 * Canonical schema format:
 *
 *   schema.fields[fieldId]
 *
 * NEVER:
 * - array-based schema assumptions
 * - schema.fields.find(...)
 *
 * IMPORTANT:
 * Runtime state and persistence differ:
 *
 * Persistence:
 * - sparse
 *
 * Runtime:
 * - fully materialized
 * - deterministic
 */
 
 import {
  FormValidationReporter,
  validateFormIntegrity
}
from "./form_validationReporter.js";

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

/* ==================================
   NORMALIZATION STEP
================================== */

/**
 * Normalize canonical eForm runtime state.
 */
export function normalizeStep(
  state,
  ctx
)
{
  if (!state)
  {
    return null;
  }
  
  ctx.formValidationReporter =
    new FormValidationReporter();

  debug(
    "[normalizeStep] start"
  );

  /* ----------------------------------
     CANONICAL FIELD MAP
  ---------------------------------- */

  const fieldMap =
    state.schema?.fields || {};

  /* ----------------------------------
     INPUT DATA
  ---------------------------------- */

  const inputData =
    state.data || {};

  const formulas =
    state.formulas || {};

  const cleanData = {};

  /* ----------------------------------
     FILTER + TYPE VALIDATION
  ---------------------------------- */

  for (
    const [id, value]
    of Object.entries(
      inputData
    )
  )
  {
    const field =
      fieldMap[id];

    /* ------------------------------
       UNKNOWN FIELD
    ------------------------------ */

    if (!field)
    {
      debug(
        "[normalizeStep] removed unknown field",
        id
      );

      continue;
    }

    let valid = true;

    /* ------------------------------
       TYPE VALIDATION
    ------------------------------ */

    switch (field.type)
    {
      case "boolean":
      {
        valid =
          typeof value ===
          "boolean";

        break;
      }

      case "number":
      {
        valid =
          typeof value ===
          "number";

        break;
      }

      case "string":

      case "date":

      case "selection":
      {
        valid =
          typeof value ===
          "string";

        break;
      }

      case "signature":
      {
        valid =

          typeof value ===
            "object" &&

          value !== null;

        break;
      }
    }

    /* ------------------------------
       KEEP VALID VALUE
    ------------------------------ */

    if (valid)
    {
      cleanData[id] =
        value;
    }

    /* ------------------------------
       INVALID VALUE
    ------------------------------ */

    else
    {
      ctx.warnings?.push({

        code:
          "INVALID_FIELD_TYPE",

        field: id
      });

      console.warn(
        "[normalizeStep] invalid field type",
        id
      );
    }
  }

  /* ----------------------------------
     MATERIALIZE RUNTIME SHAPE

     IMPORTANT:
     Runtime state must always contain
     all NON-COMPUTED schema fields.

     Formula targets belong ONLY to:
       state.computed
  ---------------------------------- */

  for (
    const [id, field]
    of Object.entries(
      fieldMap
    )
  )
  {
    /* ------------------------------
       SKIP COMPUTED TARGETS
    ------------------------------ */

    if (id in formulas)
    {
      continue;
    }

    /* ------------------------------
       VALUE ALREADY PRESENT
    ------------------------------ */

    if (id in cleanData)
    {
      continue;
    }

    /* ------------------------------
       MATERIALIZE DEFAULT VALUE
    ------------------------------ */

    switch (field.type)
    {
      case "boolean":
      {
        cleanData[id] = false;
        break;
      }

      case "number":
      {
        cleanData[id] = 0;
        break;
      }

      case "string":

      case "date":

      case "selection":
      {
        cleanData[id] = "";
        break;
      }

      case "signature":
      {
        cleanData[id] = null;
        break;
      }

      default:
      {
        cleanData[id] = null;
      }
    }
  }

  /* ----------------------------------
     NORMALIZE SCHEMA

     IMPORTANT:
     Guarantee canonical map structure.
  ---------------------------------- */

  state.schema = {

    ...(state.schema || {}),

    fields:
      fieldMap
  };

  /* ----------------------------------
     NORMALIZE RUNTIME STRUCTURES
  ---------------------------------- */

  state.data =
    cleanData;

  state.formulas =
    formulas;

  state.layout =

    Array.isArray(
      state.layout
    )

      ? state.layout

      : [];

  state.computeErrors =

    Array.isArray(
      state.computeErrors
    )

      ? state.computeErrors

      : [];

  state.files =

    Array.isArray(
      state.files
    )

      ? state.files

      : [];

  /* ----------------------------------
     FORM VALIDATION

     IMPORTANT:
     Validation runs AFTER
     normalization so it operates
     on canonical state.

     IMPORTANT:
     Validation runs BEFORE
     compute.
  ---------------------------------- */

  if (
    ctx?.formValidationReporter
  )
  {
    validateFormIntegrity(
      state,
      ctx.formValidationReporter
    );
  }

  debug(
    "[normalizeStep] completed"
  );

  return state;
}
