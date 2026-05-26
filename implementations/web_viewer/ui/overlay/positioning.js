// implementations/web_viewer/overlay/positioning.js

/**
 * Overlay positioning helpers.
 *
 * Responsibilities:
 * - resolve field screen geometry
 * - align HTML overlays with SVG fields
 * - compensate browser rendering differences
 *
 * IMPORTANT:
 * HTML inputs and SVG geometry do NOT
 * align perfectly across browsers.
 *
 * Small visual offsets intentionally improve:
 * - perceived alignment
 * - editor positioning
 * - overlay appearance
 *
 * IMPORTANT:
 * Positioning must use:
 * - actual rendered geometry
 *
 * NEVER:
 * - rely on full group bounds
 * - use semantic wrapper geometry
 */

/* ==================================
   FIELD SCREEN RECT
================================== */

/**
 * Resolve viewport-aligned field rect.
 *
 * Returns:
 *
 * {
 *   left,
 *   top,
 *   width,
 *   height
 * }
 */
export function getFieldScreenRect(
  el
)
{
  if (!el)
  {
    return null;
  }

  /* ----------------------------------
     RESOLVE VISUAL GEOMETRY

     IMPORTANT:
     Use primitive rendered geometry
     instead of SVG group bounds.
  ---------------------------------- */

  const geometry =

    el.querySelector(
      "rect, foreignObject, circle, line"
    ) ||

    el;

  const rect =
    geometry.getBoundingClientRect();

  /* ----------------------------------
     VISUAL COMPENSATION

     IMPORTANT:
     These offsets are intentionally:
     - visual
     - browser-oriented
     - perception-tuned

     NOT mathematical corrections.
  ---------------------------------- */

  const left =
    rect.left + 1;

  const top =
    rect.top - 1;

  const width =
    rect.width - 2;

  const height =
    rect.height + 1;

  return {

    left,

    top,

    width,

    height
  };
}
