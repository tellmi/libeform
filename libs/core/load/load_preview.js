// libs/core/load/load_preview.js

/**
 * Preview SVG loader.
 *
 * Responsibilities:
 * - strip embedded container payloads
 * - validate preview SVG structure
 * - return normalized preview markup
 *
 * IMPORTANT:
 * Preview loading is intentionally:
 * - lightweight
 * - non-rendering
 * - validation-focused
 *
 * IMPORTANT:
 * This module must NOT:
 * - render SVG
 * - mutate DOM
 * - interpret eForm semantics
 *
 * IMPORTANT:
 * SVG sanitization is intentionally
 * handled later during the canonical
 * sanitization pipeline.
 */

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
   PREVIEW SVG LOADING
================================== */

/**
 * Load and validate preview SVG.
 *
 * Returns:
 * - SVG markup string
 * - empty string on failure
 */
export function loadPreviewSVG(
  text
)
{
  /* ----------------------------------
     VALIDATE INPUT
  ---------------------------------- */

  if (

    !text ||

    typeof text !== "string"
  )
  {
    return "";
  }

  /* ----------------------------------
     EMBEDDED CONTAINER MARKER

     IMPORTANT:
     preview.svg may contain embedded
     container payloads appended to
     the SVG document.
  ---------------------------------- */

  const startTag =
    "<!-- eform-container:start -->";

  const index =
    text.indexOf(startTag);

  let svgText =
    text;

  /* ----------------------------------
     REMOVE EMBEDDED CONTAINER
  ---------------------------------- */

  if (index !== -1)
  {
    svgText =
      text
        .slice(0, index)
        .trim();

    debug(
      "[loadPreviewSVG] embedded container stripped"
    );
  }

  /* ----------------------------------
     BASIC SVG VALIDATION

     IMPORTANT:
     Avoid parser normalization here.
     Canonical SVG parsing occurs
     during sanitization.
  ---------------------------------- */

  const trimmed =
    svgText
      .trimStart();

  if (
    !trimmed.startsWith("<svg")
  )
  {
    console.warn(
      "[loadPreviewSVG] invalid SVG"
    );

    return "";
  }

  /* ----------------------------------
     RETURN RAW SVG

     IMPORTANT:
     Preserve original SVG markup.
     Avoid serialization differences.
  ---------------------------------- */

  return svgText;
}
