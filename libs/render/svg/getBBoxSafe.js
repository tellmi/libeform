// libs/render/svg/getBBoxSafe.js

/**
 * Safe SVG geometry resolution.
 *
 * Responsibilities:
 * - resolve render geometry nodes
 * - provide stable SVG bounding boxes
 * - prevent rendering crashes
 *
 * IMPORTANT:
 * Rendering systems frequently wrap
 * geometry nodes inside:
 * - <g>
 * - interaction wrappers
 * - runtime containers
 *
 * This utility resolves the actual
 * geometry node before calling getBBox().
 *
 * IMPORTANT:
 * This module must remain:
 * - rendering-only
 * - DOM-only
 * - side-effect free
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
   GEOMETRY RESOLUTION
================================== */

/**
 * Resolve actual SVG geometry node.
 *
 * Supports:
 * - direct geometry nodes
 * - grouped geometry wrappers
 */
function resolveGeometryNode(
  el
)
{
  if (!el)
  {
    return null;
  }

  /* ----------------------------------
     DIRECT GEOMETRY NODE
  ---------------------------------- */

  if (
    el.matches?.(
      "rect,path,circle,ellipse,line,polygon,polyline"
    )
  )
  {
    return el;
  }

  /* ----------------------------------
     GROUP WRAPPER

     IMPORTANT:
     Many runtime renderers attach:
     - metadata
     - interaction handlers
     - overlays

     to wrapping <g> nodes.
  ---------------------------------- */

  return (

    el.querySelector?.(
      "rect,path,circle,ellipse,line,polygon,polyline"
    ) ||

    el
  );
}

/* ==================================
   SAFE BBOX
================================== */

/**
 * Safely resolve SVG bounding box.
 *
 * Returns deterministic fallback
 * dimensions on failure.
 */
export function getBBoxSafe(
  el
)
{
  const node =
    resolveGeometryNode(el);

  /* ----------------------------------
     MISSING NODE
  ---------------------------------- */

  if (!node)
  {
    return {

      x: 0,

      y: 0,

      width: 0,

      height: 0
    };
  }

  /* ----------------------------------
     SAFE getBBox()
  ---------------------------------- */

  try
  {
    const bbox =
      node.getBBox();

    debug(
      "[getBBoxSafe] bbox",
      bbox
    );

    return bbox;
  }

  catch (err)
  {
    console.warn(
      "[render/svg] getBBox failed",
      err
    );

    /* ------------------------------
       DETERMINISTIC FALLBACK

       IMPORTANT:
       Rendering must never crash
       because of SVG geometry issues.
    ------------------------------ */

    return {

      x: 0,

      y: 0,

      width: 100,

      height: 30
    };
  }
}
