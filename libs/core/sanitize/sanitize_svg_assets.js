// libs/core/sanitize/sanitize_svg_assets.js

/**
 * Canonical SVG asset sanitization.
 *
 * Responsibilities:
 * - locate all SVG-bearing runtime assets
 * - sanitize canonical SVG content
 * - centralize SVG security traversal
 * - preserve deterministic processing
 *
 * IMPORTANT:
 * This module intentionally centralizes
 * ALL SVG sanitation entry points.
 *
 * IMPORTANT:
 * This module is responsible for:
 * - layout SVGs
 * - preview SVGs
 * - embedded SVG signatures
 * - future SVG-bearing assets
 *
 * IMPORTANT:
 * This module does NOT:
 * - sanitize SVG internals itself
 * - validate semantic correctness
 * - normalize runtime structures
 *
 * IMPORTANT:
 * Standalone SVG sanitization is delegated to:
 *
 * sanitizeSVG()
 *
 * IMPORTANT:
 * Centralizing SVG asset traversal:
 * - reduces security blind spots
 * - simplifies future maintenance
 * - improves deterministic behavior
 * - stabilizes regression testing
 *
 * IMPORTANT:
 * All imported SVG content must be
 * treated as untrusted input,
 * regardless of prior origin.
 */

/* ==================================
   SVG SANITIZER
================================== */

import {
  sanitizeSVG
}
from "./sanitize_svg.js";

/* ==================================
   DEBUG CONFIGURATION
================================== */

/**
 * Conditional debug logger.
 */
function debug(...args)
{
  if (
    typeof window !== "undefined" &&
    window.EFORM_DEBUG
  )
  {
    console.log(...args);
  }
}

/* ==================================
   MAIN ENTRY
================================== */

/**
 * Sanitize all canonical SVG assets.
 */
export function sanitizeSVGAssets(
  state,
  ctx = {}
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
    return;
  }

  debug(
    "[sanitizeSVGAssets] start"
  );

  /* ----------------------------------
     PREVIEW SVG

     IMPORTANT:
     The outer preview wrapper is still
     sanitized to reduce propagation of
     dangerous payloads, even though
     native SVG execution outside the
     importer trust boundary cannot
     be fully controlled.
  ---------------------------------- */

  if (
    typeof state.previewSVG ===
      "string"
  )
  {
    debug(
      "[sanitizeSVGAssets] sanitizing preview SVG"
    );

    state.previewSVG =
      sanitizeSVG(

        state.previewSVG,

        {
          ...ctx,

          file:
            "previewSVG"
        }
      );
  }

  /* ----------------------------------
     LAYOUT SVG FILES

     IMPORTANT:
     Canonical layout SVGs are trusted
     runtime rendering assets and MUST
     always be sanitized.
  ---------------------------------- */

  if (

    state.layout &&

    typeof state.layout ===
      "object"
  )
  {
    for (
      const [

        file,

        svg
      ]

      of

      Object.entries(
        state.layout
      )
    )
    {
      if (
        typeof svg !==
          "string"
      )
      {
        continue;
      }

      debug(
        `[sanitizeSVGAssets] sanitizing layout SVG: ${file}`
      );

      debug(
        `[sanitizeSVGAssets] calling sanitizeSVG: ${file}`
      );

      state.layout[file] =
        sanitizeSVG(

          svg,

          {
            ...ctx,

            file
          }
        );
    }
  }

  /* ----------------------------------
     SVG SIGNATURES

     IMPORTANT:
     Uploaded SVG signatures are
     externally controlled content
     and MUST be sanitized during
     import regardless of prior
     upload-time sanitation.
  ---------------------------------- */

  if (

    state.data &&

    typeof state.data ===
      "object"
  )
  {
    sanitizeDataSVGs(

      state.data,

      ctx
    );
  }

  debug(
    "[sanitizeSVGAssets] completed"
  );
}

/* ==================================
   DATA SVG SANITIZATION
================================== */

/**
 * Recursively sanitize SVG-bearing
 * data fields.
 *
 * IMPORTANT:
 * This traversal intentionally uses
 * deterministic object iteration.
 */
function sanitizeDataSVGs(
  value,
  ctx,
  path = "data"
)
{
  /* ----------------------------------
     SVG STRING
  ---------------------------------- */

  if (
    typeof value ===
      "string"
  )
  {
    if (
      isSVGString(value)
    )
    {
      debug(
        `[sanitizeSVGAssets] sanitizing embedded SVG: ${path}`
      );

      return sanitizeSVG(

        value,

        {
          ...ctx,

          file:
            path
        }
      );
    }

    return value;
  }

  /* ----------------------------------
     ARRAY
  ---------------------------------- */

  if (
    Array.isArray(value)
  )
  {
    for (
      let i = 0;

      i < value.length;

      i++
    )
    {
      value[i] =
        sanitizeDataSVGs(

          value[i],

          ctx,

          `${path}[${i}]`
        );
    }

    return value;
  }

  /* ----------------------------------
     OBJECT
  ---------------------------------- */

  if (

    value &&

    typeof value ===
      "object"
  )
  {
    for (const key of Object.keys(value))
    {
      value[key] =
        sanitizeDataSVGs(

          value[key],

          ctx,

          `${path}.${key}`
        );
    }

    return value;
  }

  return value;
}

/* ==================================
   SVG DETECTION
================================== */

/**
 * Detect likely SVG markup.
 *
 * IMPORTANT:
 * This intentionally performs only
 * lightweight structural detection.
 *
 * Standalone SVG validation occurs
 * inside sanitizeSVG().
 */
function isSVGString(
  value
)
{
  if (
    typeof value !==
      "string"
  )
  {
    return false;
  }

  const trimmed =
    value.trim()
      .toLowerCase();

  return (

    trimmed.startsWith("<svg") ||

    trimmed.startsWith("<?xml")
  );
}
