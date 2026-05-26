// implementations/web_viewer/ui/overlay/renderValues.js

/**
 * Transitional viewer rendering bridge.
 *
 * Responsibilities:
 * - forward runtime rendering requests
 * - preserve legacy viewer compatibility
 * - bridge old viewer APIs to lib rendering
 *
 * IMPORTANT:
 * Historically:
 *
 *   renderValues()
 *
 * owned viewer-side rendering.
 *
 * Now:
 * - libs/render owns rendering
 * - this file only forwards calls
 *
 * FUTURE:
 * This compatibility layer will disappear
 * once all callers directly use:
 * - renderField()
 * - renderPage()
 * - renderDocument()
 */

/* ==================================
   LIB RENDERING
================================== */

import {
  renderField,
  resolveFieldRuntime
}
from "../../../../libs/render/renderField.js";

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
 * Conditional debug group start.
 */
function debugGroup(...args)
{
  if (window.EFORM_DEBUG)
  {
    console.group(...args);
  }
}

/**
 * Conditional debug group end.
 */
function debugGroupEnd()
{
  if (window.EFORM_DEBUG)
  {
    console.groupEnd();
  }
}

/* ==================================
   RENDER VALUES
================================== */

/**
 * Render all registered viewer fields.
 *
 * IMPORTANT:
 * Rendering resolves through:
 *
 *   resolveFieldRuntime()
 *
 * before delegating to:
 *
 *   renderField()
 */
export function renderValues(
  viewerState
)
{
  debugGroup(
    "[renderValues]"
  );

  /* ----------------------------------
     VALIDATE VIEWER STATE
  ---------------------------------- */

  if (!viewerState)
  {
    console.warn(
      "[renderValues] missing viewerState"
    );

    debugGroupEnd();

    return;
  }

  /* ----------------------------------
     RESOLVE FIELD MAP

     IMPORTANT:
     Transitional compatibility path.
  ---------------------------------- */

  const fieldMap =
    viewerState.ui
      ?.fieldMap || {};

  /* ----------------------------------
     RESOLVE FIELD IDS
  ---------------------------------- */

  const fieldIds =
    Object.keys(fieldMap);

  debug(
    "[renderValues] field ids",
    fieldIds
  );

  /* ----------------------------------
     RENDER LOOP
  ---------------------------------- */

  for (const fieldId of fieldIds)
  {
    try
    {
      /* ------------------------------
         RESOLVE FIELD RUNTIME
      ------------------------------ */

      const resolved =
        resolveFieldRuntime(
          viewerState,
          fieldId
        );

      if (!resolved)
      {
        continue;
      }

      /* ------------------------------
         RENDER FIELD
      ------------------------------ */

      renderField(
        resolved
      );

      debug(
        "[renderValues] render ok",
        fieldId
      );
    }

    catch (err)
    {
      console.error(
        "[renderValues] render failed",
        fieldId,
        err
      );
    }
  }

  debugGroupEnd();
}
