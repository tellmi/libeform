// implementations/web_viewer/render/register.js

/**
 * Viewer runtime field registration.
 *
 * Responsibilities:
 * - scan rendered SVG field nodes
 * - resolve canonical schema fields
 * - build runtime field registries
 * - cache geometry/text references
 * - attach live interactions
 *
 * IMPORTANT:
 * This is VIEWER runtime registration.
 *
 * It is:
 * - DOM-aware
 * - SVG-aware
 * - browser-only
 *
 * This does NOT belong in libeform.
 *
 * IMPORTANT:
 * Runtime registries are render-target aware.
 *
 * This enables simultaneous rendering of:
 * - live viewer SVG
 * - preview SVG
 * - detached export SVG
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

/**
 * Conditional warning logger.
 */
function warn(...args)
{
  console.warn(...args);
}

/* ==================================
   FIELD REGISTRATION
================================== */

/**
 * Register rendered SVG fields.
 */
export function registerFields(
  svg,
  viewerState,
  bind,
  options = {}
)
{
  const {
    targetId = "live"
  } = options;

  /* ----------------------------------
     VALIDATE SVG
  ---------------------------------- */

  if (!svg)
  {
    warn(
      "[registerFields] missing svg"
    );

    return;
  }

  /* ----------------------------------
     VALIDATE VIEWER STATE
  ---------------------------------- */

  if (!viewerState)
  {
    warn(
      "[registerFields] missing viewerState"
    );

    return;
  }

  /* ----------------------------------
     ENSURE UI RUNTIME
  ---------------------------------- */

  if (!viewerState.ui)
  {
    viewerState.ui = {};
  }

  if (!viewerState.ui.fields)
  {
    viewerState.ui.fields = {};
  }

  if (!viewerState.ui.fieldMap)
  {
    viewerState.ui.fieldMap = {};
  }

  /* ----------------------------------
     ENSURE TARGET RUNTIME MAP

     IMPORTANT:
     Registries are isolated by:
       targetId
  ---------------------------------- */

  if (
    !viewerState.ui.fieldMap[
      targetId
    ]
  )
  {
    viewerState.ui.fieldMap[
      targetId
    ] = {};
  }

  const targetFieldMap =
    viewerState.ui.fieldMap[
      targetId
    ];

  /* ----------------------------------
     RESOLVE CANONICAL FORM
  ---------------------------------- */

  const form =
    viewerState.form;

  if (!form)
  {
    warn(
      "[registerFields] missing form"
    );

    return;
  }

  /* ----------------------------------
     RESOLVE CANONICAL FIELD MAP

     IMPORTANT:
     Canonical schema format:

       schema.fields[fieldId]

     NEVER:
     - schema.fields.find(...)
     - array schema assumptions
  ---------------------------------- */

  const schemaFieldMap =
    form.schema?.fields || {};

  /* ----------------------------------
     RESOLVE SVG FIELD NODES
  ---------------------------------- */

  const fieldNodes =
    svg.querySelectorAll(
      "[data-eform-field]"
    );

  fieldNodes.forEach((el) =>
  {
    const fieldId =
      el.getAttribute(
        "data-eform-field"
      );

    if (!fieldId)
    {
      return;
    }

    /* ------------------------------
       RESOLVE SCHEMA FIELD
    ------------------------------ */

    const field =
      schemaFieldMap[
        fieldId
      ];

    if (!field)
    {
      warn(
        "[registerFields] unknown field",
        fieldId
      );

      return;
    }

    /* ------------------------------
       RESOLVE GEOMETRY NODE

       IMPORTANT:
       Geometry must NEVER use:
         <g> bounds

       Overlay positioning requires:
       - primitive SVG geometry
    ------------------------------ */

    const geometryNode =
      el.querySelector(
        "rect, line, circle, ellipse, path"
      );

    /* ------------------------------
       RESOLVE TEXT TARGET

       IMPORTANT:
       Rendering owns the ENTIRE
       root <text> node.

       NEVER mutate nested <tspan>
       nodes individually.

       Prevents:
       - duplicate glyph rendering
       - inherited SVG conflicts
       - mixed typography trees
    ------------------------------ */

    const textNode =
      el.querySelector(
        "text"
      );

    debug(
      "[registerFields] text target",
      fieldId,
      textNode
    );

    /* ------------------------------
       CREATE FIELD REGISTRY
    ------------------------------ */

    const registry = {

      targetId,

      fieldId,

      field,

      group: el,

      element: el,

      geometryNode,

      textNode
    };

    /* ------------------------------
       STORE TARGET REGISTRY
    ------------------------------ */

    targetFieldMap[fieldId] =
      registry;

    /* ------------------------------
       LEGACY LIVE REGISTRY

       IMPORTANT:
       Preserves compatibility with
       existing viewer runtime paths.

       Planned future removal once
       target-aware runtime fully
       propagates through viewer.
    ------------------------------ */

    if (targetId === "live")
    {
      viewerState.ui.fields[
        fieldId
      ] = registry;
    }

    /* ------------------------------
       ATTACH INTERACTION

       IMPORTANT:
       Only live targets receive:
       - pointer interaction
       - keyboard interaction
    ------------------------------ */

    if (targetId === "live")
    {
      bind?.(
        el,
        viewerState,
        fieldId
      );
    }
  });
}
