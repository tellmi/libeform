// libs/runtime/createViewerState.js

import {
  createFormState
}
from "../core/state/createFormState.js";

/**
 * Create viewer runtime state.
 *
 * Responsibilities:
 * - compose canonical form state
 * - initialize UI/runtime structures
 * - initialize render target registries
 * - stabilize runtime rendering ownership
 *
 * IMPORTANT:
 * Canonical form state lives in:
 *
 *   viewerState.form
 *
 * IMPORTANT:
 * UI/runtime state lives in:
 *
 *   viewerState.ui
 *
 * IMPORTANT:
 * This module is the SINGLE SOURCE
 * OF TRUTH for viewer runtime shape.
 */

/* ==================================
   CREATE VIEWER STATE
================================== */

export function createViewerState()
{
  return {

    /* ----------------------------------
       CANONICAL FORM STATE
    ---------------------------------- */

    form:
      createFormState(),

    /* ----------------------------------
       VIEWER/UI RUNTIME STATE
    ---------------------------------- */

    ui: {

      /* ------------------------------
         PAGE NAVIGATION
      ------------------------------ */

      currentPageIndex: 0,

      /* ------------------------------
         ACTIVE FIELD
      ------------------------------ */

      activeFieldId: null,

      /* ------------------------------
         FIELD RUNTIME REGISTRY

         IMPORTANT:
         Runtime field registries
         are target-scoped.

         Example:

         fieldMap: {
           live: {},
           preview: {},
           export: {}
         }
      ------------------------------ */

      fieldMap: {},

      /* ------------------------------
         PAGE CACHE

         IMPORTANT:
         Foundation for:
         - detached previews
         - export rendering
         - thumbnail rendering
         - worker rendering

         Structure:

         pageCache[targetId][pageIndex]
      ------------------------------ */

      pageCache: {},

      /* ------------------------------
         RENDER TARGET REGISTRY

         IMPORTANT:
         Tracks active rendering
         environments.

         Initial target:
         - live

         Future targets:
         - preview
         - export
         - worker
         - detached
      ------------------------------ */

      renderTargets: {

        live: {

          id: "live",

          interactive: true,

          detached: false
        }
      }
    }
  };
}
