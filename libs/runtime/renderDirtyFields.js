// libs/runtime/renderDirtyFields.js

import {
  resolveFieldRuntime,
  renderField
}
from "../render/renderField.js";

/**
 * Incremental rendering orchestration runtime.
 *
 * Responsibilities:
 * - propagate field updates
 * - route rendering into targets
 * - isolate detached rendering
 * - preserve incremental rendering semantics
 *
 * IMPORTANT:
 * This module is the retained incremental
 * rendering propagation layer.
 *
 * IMPORTANT:
 * This layer owns:
 * - render target propagation
 * - render target filtering
 * - inactive target suppression
 * - detached rendering isolation
 *
 * FUTURE:
 * - dirty page propagation
 * - async render scheduling
 * - worker dispatch
 * - render priorities
 * - batched rendering
 */

/* ==================================
   RENDER DIRTY FIELDS
================================== */

/**
 * Render dirty field set into
 * active rendering targets.
 */
export function renderDirtyFields(
  viewerState,
  dirtyFields = [],
  options = {}
)
{
  const {

    targetIds = null,

    includeDetached = true,

    interactiveOnly = false

  } = options;

  /* ----------------------------------
     VIEWER STATE
  ---------------------------------- */

  if (!viewerState)
  {
    console.warn(
      "[renderDirtyFields] missing viewerState"
    );

    return;
  }

  /* ----------------------------------
     FIELD TARGET REGISTRY
  ---------------------------------- */

  const fieldTargets =
    viewerState.ui?.fieldMap;

  if (!fieldTargets)
  {
    console.warn(
      "[renderDirtyFields] missing fieldMap"
    );

    return;
  }

  /* ----------------------------------
     RENDER TARGET REGISTRY
  ---------------------------------- */

  const renderTargets =
    viewerState.ui
      ?.renderTargets || {};

  /* ----------------------------------
     TARGET RESOLUTION

     IMPORTANT:
     Explicit targetIds override
     automatic propagation.
  ---------------------------------- */

  const candidateTargetIds =

    targetIds ||

    Object.keys(
      fieldTargets
    );

  /* ----------------------------------
     TARGET FILTERING

     IMPORTANT:
     Central propagation policy layer.
  ---------------------------------- */

  const activeTargetIds =
    candidateTargetIds.filter(
      targetId =>
      {
        const target =
          renderTargets[
            targetId
          ];

        /* ------------------------------
           UNKNOWN TARGET
        ------------------------------ */

        if (!target)
        {
          return false;
        }

        /* ------------------------------
           DETACHED FILTER
        ------------------------------ */

        if (

          !includeDetached &&

          target.detached
        )
        {
          return false;
        }

        /* ------------------------------
           INTERACTIVE FILTER
        ------------------------------ */

        if (

          interactiveOnly &&

          !target.interactive
        )
        {
          return false;
        }

        return true;
      }
    );

  console.group(
    "[renderDirtyFields]"
  );

  console.log(
    "[renderDirtyFields] targets",
    activeTargetIds
  );

  console.log(
    "[renderDirtyFields] dirty",
    dirtyFields
  );

  /* ----------------------------------
     TARGET LOOP
  ---------------------------------- */

  for (
    const targetId of
    activeTargetIds
  )
  {
    console.group(
      `[renderDirtyFields] target ${targetId}`
    );

    /* ------------------------------
       FIELD LOOP
    ------------------------------ */

    for (
      const fieldId of
      dirtyFields
    )
    {
      try
      {
        const resolved =
          resolveFieldRuntime(

            viewerState,

            fieldId,

            {
              targetId
            }
          );

        if (!resolved)
        {
          continue;
        }

        renderField(
          resolved
        );

        console.log(
          "[renderDirtyFields] rendered",
          fieldId
        );
      }

      catch (err)
      {
        console.error(
          "[renderDirtyFields] render failed",
          {
            targetId,
            fieldId,
            err
          }
        );
      }
    }

    console.groupEnd();
  }

  console.groupEnd();
}
