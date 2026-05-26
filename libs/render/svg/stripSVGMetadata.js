// libs/render/svg/stripSVGMetadata.js

/**
 * Render-safe SVG metadata cleanup.
 *
 * Responsibilities:
 * - remove BOM markers
 * - remove XML declarations
 * - remove DOCTYPE declarations
 * - normalize renderable SVG strings
 *
 * IMPORTANT:
 * This module performs ONLY
 * render-safe cleanup.
 *
 * IMPORTANT:
 * This module is NOT responsible for:
 * - security sanitization
 * - script removal
 * - attribute filtering
 * - hostile SVG handling
 *
 * Security sanitization belongs to:
 * - libs/core/sanitize
 */

/* ==================================
   STRIP SVG METADATA
================================== */

/**
 * Remove non-render metadata from SVG.
 *
 * Returns:
 * - cleaned SVG string
 * - empty string for invalid input
 */
export function stripSVGMetadata(
  svgText
)
{
  /* ----------------------------------
     VALIDATE INPUT
  ---------------------------------- */

  if (
    typeof svgText !== "string"
  )
  {
    return "";
  }

  return svgText

    /* --------------------------------
       REMOVE UTF-8 BOM
    -------------------------------- */

    .replace(
      /^\uFEFF/,
      ""
    )

    /* --------------------------------
       REMOVE XML DECLARATION

       Example:
       <?xml version="1.0"?>
    -------------------------------- */

    .replace(
      /<\?xml[\s\S]*?\?>/gi,
      ""
    )

    /* --------------------------------
       REMOVE DOCTYPE

       IMPORTANT:
       Render/runtime systems do not
       require external DTD handling.
    -------------------------------- */

    .replace(
      /<!DOCTYPE[\s\S]*?>/gi,
      ""
    )

    /* --------------------------------
       NORMALIZE WHITESPACE
    -------------------------------- */

    .trim();
}
