// implementations/web_viewer/overlay/overlay.js

/**
 * Overlay positioning and lifecycle utilities.
 *
 * Responsibilities:
 * - create detached HTML overlays
 * - position overlays above SVG geometry
 * - manage overlay registry
 * - support overlay cleanup
 *
 * IMPORTANT:
 * Overlays are HTML interaction surfaces
 * positioned above rendered SVG fields.
 *
 * Examples:
 * - text editor
 * - number editor
 * - date picker
 * - dropdown
 *
 * IMPORTANT:
 * Overlay positioning operates exclusively
 * on geometry nodes resolved during
 * runtime registration.
 *
 * NEVER:
 * - recover geometry dynamically
 * - infer fallback DOM targets
 * - use group-level SVG bounds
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
   ACTIVE OVERLAY REGISTRY
================================== */

/**
 * Active overlay registry.
 *
 * Structure:
 *
 *   Map<fieldId, overlayApi>
 */
const overlays =
  new Map();

/* ==================================
   CREATE OVERLAY
================================== */

/**
 * Create and mount overlay.
 *
 * Returns:
 *
 * {
 *   element,
 *   remove
 * }
 */
export function createOverlay({

  fieldId,

  element,

  rect,

  className =
    "eform-overlay",

  zIndex = 99999
})
{
  /* ----------------------------------
     VALIDATE INPUT
  ---------------------------------- */

  if (!fieldId)
  {
    throw new Error(
      "createOverlay: missing fieldId"
    );
  }

  if (!element)
  {
    throw new Error(
      "createOverlay: missing element"
    );
  }

  if (!rect)
  {
    throw new Error(
      "createOverlay: missing rect"
    );
  }

  /* ----------------------------------
     SINGLE OVERLAY PER FIELD
  ---------------------------------- */

  removeOverlay(fieldId);

  /* ----------------------------------
     APPLY CLASS
  ---------------------------------- */

  element.classList.add(
    className
  );

  element.dataset.field =
    fieldId;

  /* ----------------------------------
     BASE OVERLAY STYLE
  ---------------------------------- */

  element.style.boxSizing =
    "border-box";

  element.style.margin =
    "0";

  element.style.transform =
    "none";

  element.style.maxWidth =
    "none";

  /* ----------------------------------
     APPLY POSITION
  ---------------------------------- */

  applyOverlayRect(
    element,
    rect
  );

  element.style.zIndex =
    String(zIndex);

  /* ----------------------------------
     MOUNT OVERLAY
  ---------------------------------- */

  document.body.appendChild(
    element
  );

  debug(
    "[overlay] mounted",
    fieldId
  );

  /* ----------------------------------
     OVERLAY API
  ---------------------------------- */

  const api = {

    element,

    remove()
    {
      try
      {
        element.remove();
      }

      catch
      {
        /* ignore DOM removal failures */
      }

      overlays.delete(
        fieldId
      );

      debug(
        "[overlay] removed",
        fieldId
      );
    }
  };

  overlays.set(
    fieldId,
    api
  );

  return api;
}

/* ==================================
   REMOVE OVERLAY
================================== */

/**
 * Remove overlay for field.
 */
export function removeOverlay(
  fieldId
)
{
  const overlay =
    overlays.get(fieldId);

  if (!overlay)
  {
    return;
  }

  try
  {
    overlay.remove?.();
  }

  catch (err)
  {
    console.warn(
      "[overlay] remove failed",
      err
    );
  }

  overlays.delete(
    fieldId
  );
}

/* ==================================
   REMOVE ALL OVERLAYS
================================== */

/**
 * Remove all active overlays.
 */
export function removeAllOverlays()
{
  Array
    .from(overlays.keys())
    .forEach(removeOverlay);
}

/* ==================================
   OVERLAY QUERY
================================== */

/**
 * Check whether overlay exists.
 */
export function hasOverlay(
  fieldId
)
{
  return overlays.has(fieldId);
}

/**
 * Resolve overlay API.
 */
export function getOverlay(
  fieldId
)
{
  return (
    overlays.get(fieldId) ||
    null
  );
}

/* ==================================
   POSITION HELPERS
================================== */

/**
 * Resolve viewport-aligned overlay rect.
 *
 * IMPORTANT:
 * Caller MUST provide:
 * - exact runtime geometry node
 *
 * NEVER:
 * - infer fallback geometry
 * - recover DOM nodes dynamically
 */
export function getOverlayRect(
  geometryNode
)
{
  if (!geometryNode)
  {
    return null;
  }

  const rect =
    geometryNode
      .getBoundingClientRect();

  return {

    left:
      rect.left,

    top:
      rect.top,

    width:
      rect.width,

    height:
      rect.height
  };
}

/* ==================================
   APPLY RECT
================================== */

/**
 * Apply fixed-position viewport rect.
 *
 * IMPORTANT:
 * Prevents browser minimum sizing
 * behavior for:
 * - textarea overlays
 * - input overlays
 */
export function applyOverlayRect(
  element,
  rect
)
{
  element.style.position =
    "fixed";

  element.style.left =
    `${rect.left}px`;

  element.style.top =
    `${rect.top}px`;

  element.style.width =
    `${rect.width}px`;

  element.style.height =
    `${rect.height}px`;

  /* ----------------------------------
     PREVENT MINIMUM AUTO-SIZING
  ---------------------------------- */

  element.style.minWidth =
    "0";

  element.style.minHeight =
    "0";
}
