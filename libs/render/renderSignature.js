// libs/render/renderSignature.js

/**
 * Signature rendering runtime.
 *
 * Responsibilities:
 * - render signature SVG content
 * - sanitize embedded signature input
 * - scale signatures into field geometry
 * - preserve deterministic rendering
 *
 * IMPORTANT:
 * Canonical signature storage preserves
 * standalone SVG semantics.
 *
 * Rendering converts standalone SVG
 * documents into embeddable SVG content.
 *
 * IMPORTANT:
 * Rendering preserves:
 * - sanitized content
 * - defs
 * - viewBox dimensions
 * - scaling semantics
 *
 * IMPORTANT:
 * This module is rendering-only.
 *
 * Security sanitization belongs to:
 * - libs/core/sanitize
 */

/* ==================================
   SANITIZATION
================================== */

import {
  sanitizeSVG
}
from "../../../libs/core/sanitize/sanitize_svg.js";

/* ==================================
   SVG GEOMETRY
================================== */

import {
  getBBoxSafe
}
from "../../../libs/render/svg/getBBoxSafe.js";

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
   RENDER SIGNATURE
================================== */

/**
 * Render uploaded signature SVG
 * into live/detached SVG runtime.
 */
export function renderSignature(
  target,
  svgString
)
{
  /* ----------------------------------
     INPUT VALIDATION
  ---------------------------------- */

  if (

    !target ||

    !svgString ||

    typeof svgString !==
      "string"
  )
  {
    return;
  }

  /* ----------------------------------
     FIELD CONTAINER
  ---------------------------------- */

  const fieldContainer =

    target.closest?.(
      "[data-eform-field]"
    ) ||

    target;

  if (!fieldContainer)
  {
    return;
  }

  const fieldId =
    fieldContainer.getAttribute(
      "data-eform-field"
    );

  if (!fieldId)
  {
    console.warn(
      "[signature] no signature field found"
    );

    return;
  }

  const doc =
    fieldContainer.ownerDocument;

  if (!doc)
  {
    return;
  }

  /* ----------------------------------
     GEOMETRY NODE
  ---------------------------------- */

  const geometry =
    Array
      .from(
        fieldContainer.children
      )
      .find(el =>
        el.matches?.(
          "rect,path,circle,ellipse"
        )
      );

  if (!geometry)
  {
    console.warn(
      "[signature] missing geometry"
    );

    return;
  }

  /* ----------------------------------
     REMOVE PREVIOUS SIGNATURE
  ---------------------------------- */

  clearSignature(
    fieldContainer,
    fieldId
  );

  /* ----------------------------------
     SANITIZE SVG
  ---------------------------------- */

  let cleanedSVG;

  try
  {
    cleanedSVG =
      sanitizeSVG(
        svgString
      );
  }

  catch (err)
  {
    console.warn(
      "[signature] sanitize failed",
      err
    );

    return;
  }

  if (!cleanedSVG)
  {
    console.warn(
      "[signature] empty sanitized SVG"
    );

    return;
  }

  /* ----------------------------------
     PARSE SVG
  ---------------------------------- */

  const parsed =
    new DOMParser()
      .parseFromString(
        cleanedSVG,
        "image/svg+xml"
      );

  /* ----------------------------------
     PARSE VALIDATION
  ---------------------------------- */

  if (
    parsed.querySelector(
      "parsererror"
    )
  )
  {
    console.warn(
      "[signature] invalid SVG"
    );

    return;
  }

  const signatureSVG =
    parsed.documentElement;

  if (!signatureSVG)
  {
    return;
  }

  /* ----------------------------------
     ROOT VALIDATION
  ---------------------------------- */

  if (
    signatureSVG.tagName !==
    "svg"
  )
  {
    console.warn(
      "[signature] root is not svg"
    );

    return;
  }

  /* ----------------------------------
     TARGET GEOMETRY

     IMPORTANT:
     Detached/export rendering may
     return zero-sized getBBox()
     values depending on browser/runtime.

     Therefore explicit geometry
     attributes are used as fallback.
  ---------------------------------- */

  let bbox =
    getBBoxSafe(
      geometry
    );

  /* ----------------------------------
     ATTRIBUTE FALLBACK
  ---------------------------------- */

  if (

    !bbox ||

    bbox.width <= 0 ||

    bbox.height <= 0
  )
  {
    const x =
      Number(
        geometry.getAttribute("x")
      ) || 0;

    const y =
      Number(
        geometry.getAttribute("y")
      ) || 0;

    const width =
      Number(
        geometry.getAttribute("width")
      ) || 100;

    const height =
      Number(
        geometry.getAttribute("height")
      ) || 40;

    bbox = {

      x,

      y,

      width,

      height
    };

    debug(
      "[signature] bbox fallback",
      bbox
    );
  }

  /* ----------------------------------
     SOURCE DIMENSIONS
  ---------------------------------- */

  const {

    width: sigWidth,

    height: sigHeight

  } = getSignatureSize(
    signatureSVG
  );

  /* ----------------------------------
     INVALID SOURCE SIZE
  ---------------------------------- */

  if (

    sigWidth <= 0 ||

    sigHeight <= 0
  )
  {
    console.warn(
      "[signature] invalid dimensions"
    );

    return;
  }

  /* ----------------------------------
     SCALE + POSITION
  ---------------------------------- */

  const scale =
    Math.min(

      bbox.width / sigWidth,

      bbox.height / sigHeight

    ) * 0.9;

  const offsetX =
    (
      bbox.width -
      sigWidth * scale
    ) / 2;

  const offsetY =
    (
      bbox.height -
      sigHeight * scale
    ) / 2;

  /* ----------------------------------
     ROOT GROUP
  ---------------------------------- */

  const rootGroup =
    doc.createElementNS(
      "http://www.w3.org/2000/svg",
      "g"
    );

  rootGroup.setAttribute(
    "class",
    "signature"
  );

  rootGroup.setAttribute(
    "data-field",
    fieldId
  );

  rootGroup.setAttribute(
    "pointer-events",
    "none"
  );

  rootGroup.setAttribute(
    "transform",
    buildTransform({

      x:
        bbox.x + offsetX,

      y:
        bbox.y + offsetY,

      scale
    })
  );

  /* ----------------------------------
     IMPORT SVG ROOT
  ---------------------------------- */

  const imported =
    doc.importNode(
      signatureSVG,
      true
    );

  /* ----------------------------------
     ENSURE VIEWBOX

     IMPORTANT:
     Scaling depends on deterministic
     coordinate systems.
  ---------------------------------- */

  if (
    !imported.hasAttribute(
      "viewBox"
    )
  )
  {
    imported.setAttribute(

      "viewBox",

      `0 0 ${sigWidth} ${sigHeight}`
    );
  }

  /* ----------------------------------
     MOVE CHILDREN ONLY

     IMPORTANT:
     Rendering embeds SVG CONTENT,
     not nested SVG viewport roots.
  ---------------------------------- */

  while (
    imported.childNodes.length > 0
  )
  {
    rootGroup.appendChild(
      imported.childNodes[0]
    );
  }

  /* ----------------------------------
     INSERT INTO SVG
  ---------------------------------- */

  fieldContainer.appendChild(
    rootGroup
  );

  debug(
    "[signature] rendered",
    fieldId
  );
}

/* ==================================
   CLEAR SIGNATURE
================================== */

/**
 * Remove previously rendered
 * signature nodes for field.
 */
function clearSignature(
  container,
  fieldId
)
{
  container
    .querySelectorAll(
      `.signature[data-field="${fieldId}"]`
    )
    .forEach(node =>
    {
      node.remove();
    });
}

/* ==================================
   SIGNATURE SIZE
================================== */

/**
 * Resolve source SVG dimensions.
 *
 * Priority:
 * 1. viewBox
 * 2. width/height attributes
 * 3. deterministic fallback
 */
function getSignatureSize(
  svg
)
{
  let width = 100;
  let height = 50;

  const viewBox =
    svg.getAttribute(
      "viewBox"
    );

  /* ----------------------------------
     VIEWBOX
  ---------------------------------- */

  if (viewBox)
  {
    const parts =
      viewBox
        .split(/\s+/)
        .map(Number);

    if (parts.length === 4)
    {
      width =
        parts[2];

      height =
        parts[3];
    }

    return {

      width,

      height
    };
  }

  /* ----------------------------------
     WIDTH / HEIGHT ATTRIBUTES
  ---------------------------------- */

  width =
    parseFloat(
      svg.getAttribute(
        "width"
      )
    ) || width;

  height =
    parseFloat(
      svg.getAttribute(
        "height"
      )
    ) || height;

  return {

    width,

    height
  };
}

/* ==================================
   SVG TRANSFORM
================================== */

/**
 * Build deterministic SVG transform.
 */
function buildTransform({

  x,

  y,

  scale
})
{
  return `
    translate(${x}, ${y})
    scale(${scale})
  `
    .replace(/\s+/g, " ")
    .trim();
}
