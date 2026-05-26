// libs/core/sanitize/sanitize.eform.js

/**
 * Canonical sanitization stage.
 *
 * Responsibilities:
 * - sanitize raw structures
 * - sanitize user-controlled content
 * - remove unsafe values
 * - stabilize malformed input
 *
 * IMPORTANT:
 * Sanitization order:
 * - BEFORE validation
 * - BEFORE normalization
 * - BEFORE computation
 *
 * IMPORTANT:
 * Sanitization must NOT:
 * - normalize runtime structures
 * - validate semantic correctness
 * - compute derived values
 *
 * IMPORTANT:
 * This stage intentionally mutates
 * canonical runtime state.
 */

/* ==================================
   SANITIZERS
================================== */

import {
  sanitizeSVGAssets
}
from "./sanitize_svg_assets.js";

import {
  sanitizeData
}
from "./sanitize_data.js";

import {
  sanitizeSchema
}
from "./sanitize_schema.js";

import {
  sanitizeZipStructure
}
from "./sanitize_zip.js";

import {
  sanitizeFormulas
}
from "./sanitize_formulas.js";

/* ==================================
   SANITIZATION REPORTER
================================== */

import {
  SanitizationReporter
}
from "./sanitationReporter.js";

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
   SANITIZATION STEP
================================== */

/**
 * Sanitize canonical eForm runtime state.
 */
export function sanitizeStep(
  state,
  ctx
)
{
  /* ----------------------------------
     VALIDATE INPUT
  ---------------------------------- */

  if (

    !state ||

    typeof state !== "object"
  )
  {
    throw new Error(
      "Invalid eForm input"
    );
  }

  debug(
    "[sanitizeStep] start"
  );

  /* ----------------------------------
     SANITIZATION REPORTER
  ---------------------------------- */

  const reporter =
    new SanitizationReporter();

  /* ----------------------------------
     SANITIZATION CONTEXT
  ---------------------------------- */

  const sanitizeContext = {

    reporter,

  };

  /* ----------------------------------
     EXPOSE REPORTER
  ---------------------------------- */

  state.sanitizationReport =
    reporter;

  if (

    ctx &&

    typeof ctx === "object"
  )
  {
    ctx.sanitizationReporter =
      reporter;
  }

  /* ----------------------------------
     ZIP STRUCTURE

     IMPORTANT:
     Container-level sanitization only.
  ---------------------------------- */

  if (state.zip)
  {
    sanitizeZipStructure(

      state,

      sanitizeContext
    );

    debug(
      "[sanitizeStep] ZIP sanitized"
    );
  }

  /* ----------------------------------
     SVG ASSETS

     IMPORTANT:
     All canonical SVG-bearing runtime
     assets must be sanitized before:
     - validation
     - normalization
     - rendering
     - export
  ---------------------------------- */

  sanitizeSVGAssets(

    state,

    sanitizeContext
  );

  debug(
    "[sanitizeStep] SVG assets sanitized"
  );

  /* ----------------------------------
     SCHEMA
  ---------------------------------- */

  if (

    state.schema &&

    typeof state.schema ===
      "object"
  )
  {
    state.schema =
      sanitizeSchema(

        state.schema,

        sanitizeContext
      );

    debug(
      "[sanitizeStep] schema sanitized"
    );
  }

  /* ----------------------------------
     DATA
  ---------------------------------- */

  if (

    state.data &&

    typeof state.data ===
      "object"
  )
  {
    state.data =
      sanitizeData(

        state.data,

        sanitizeContext
      );

    debug(
      "[sanitizeStep] data sanitized"
    );
  }

  /* ----------------------------------
     FORMULAS
  ---------------------------------- */

  if (

    state.formulas &&

    typeof state.formulas ===
      "object"
  )
  {
    state.formulas =
      sanitizeFormulas(

        state.formulas,

        sanitizeContext
      );

    debug(
      "[sanitizeStep] formulas sanitized"
    );
  }

  debug(
    "[sanitizeStep] completed"
  );

  return state;
}
