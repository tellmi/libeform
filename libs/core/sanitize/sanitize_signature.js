// libs/core/sanitize/sanitize_signature.js

/**
 * Signature SVG sanitization.
 *
 * Responsibilities:
 * - sanitize hostile SVG input
 * - remove unsafe SVG elements/attributes
 * - strip XML declarations implicitly
 * - remove outer <svg> wrapper
 * - preserve graphical child content
 * - normalize embeddable SVG fragments
 *
 * IMPORTANT:
 * Returned value is NOT a standalone
 * SVG document anymore.
 *
 * IMPORTANT:
 * Returned value is wrapped into a
 * single <g> root to guarantee valid
 * XML structure.
 *
 * IMPORTANT:
 * This module produces embeddable
 * SVG fragments intended for:
 * - inline rendering
 * - signature placement
 * - SVG composition
 */

/* ==================================
   SVG SANITIZER
================================== */

import {
  sanitizeSVG
}
from "./sanitize_svg.js";

/* ==================================
   SVG NAMESPACE
================================== */

const SVG_NS =
  "http://www.w3.org/2000/svg";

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
   SIGNATURE SANITIZATION
================================== */

/**
 * Sanitize uploaded signature SVG
 * and convert it into an embeddable
 * SVG fragment.
 *
 * Returns:
 * - sanitized <g> fragment
 * - empty string on failure
 */
export function sanitizeSignature(
  svgString,
  ctx = {}
)
{
  /* ----------------------------------
     SANITIZE AS FULL SVG
  ---------------------------------- */

  const cleanSVG =
    sanitizeSVG(

      svgString,

      {
        ...ctx,

        file:
          ctx.file ||
          "signature.svg"
      }
    );

  if (!cleanSVG)
  {
    ctx.reporter?.report({

      type:
        "signature",

      file:
        ctx.file ||
        "signature.svg",

      category:
        "invalid-signature-svg",

      securityImpact:
        "clean",

      severity:
        "warning",

      action:
        "removed",

      message:
        "Invalid signature SVG rejected"
    });

    return "";
  }

  debug(
    "[sanitizeSignature] SVG sanitized"
  );

  /* ----------------------------------
     PARSE SANITIZED SVG
  ---------------------------------- */

  let doc;

  try
  {
    const parser =
      new DOMParser();

    doc =
      parser.parseFromString(

        cleanSVG,

        "image/svg+xml"
      );
  }

  catch
  {
    ctx.reporter?.report({

      type:
        "signature",

      file:
        ctx.file ||
        "signature.svg",

      category:
        "signature-parse-failure",

      securityImpact:
        "suspicious",

      severity:
        "warning",

      action:
        "removed",

      message:
        "Sanitized signature SVG could not be parsed"
    });

    return "";
  }

  /* ----------------------------------
     ROOT VALIDATION
  ---------------------------------- */

  const root =
    doc.documentElement;

  if (

    !root ||

    root.nodeName.toLowerCase() !==
      "svg"
  )
  {
    ctx.reporter?.report({

      type:
        "signature",

      file:
        ctx.file ||
        "signature.svg",

      category:
        "invalid-signature-root",

      securityImpact:
        "suspicious",

      severity:
        "warning",

      action:
        "removed",

      message:
        "Invalid signature SVG root rejected"
    });

    return "";
  }

  /* ----------------------------------
     CREATE SINGLE ROOT GROUP

     IMPORTANT:
     Signature fragments may contain:
     - <defs>
     - <g>
     - multiple sibling nodes

     Returning multiple roots creates
     invalid embeddable XML fragments.

     Therefore all children are wrapped
     into a single <g> root.
  ---------------------------------- */

  const wrapper =
    doc.createElementNS(

      SVG_NS,

      "g"
    );

  /* ----------------------------------
     MOVE CHILDREN
  ---------------------------------- */

  while (root.firstChild)
  {
    wrapper.appendChild(
      root.firstChild
    );
  }

  /* ----------------------------------
     SERIALIZE FRAGMENT
  ---------------------------------- */

  const serializer =
    new XMLSerializer();

  const result =
    serializer
      .serializeToString(
        wrapper
      )
      .trim();

  debug(
    "[sanitizeSignature] fragment created"
  );

  return result;
}
