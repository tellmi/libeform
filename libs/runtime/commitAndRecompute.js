// libs/runtime/commitAndRecompute.js

import {
  commit
}
from "../core/commit/commit.js";

/**
 * Runtime commit + recompute orchestration.
 *
 * Responsibilities:
 * - commit canonical field values
 * - trigger compute propagation
 * - collect dirty render candidates
 * - coordinate incremental runtime updates
 *
 * IMPORTANT:
 * Runtime recompute no longer assumes:
 *
 *   full document rerender
 *
 * Incremental rendering now propagates:
 * - committed fields
 * - computed outputs
 * - future dependency invalidation
 *
 * FUTURE:
 * This module becomes the foundation for:
 * - dependency graph propagation
 * - incremental rendering
 * - page invalidation
 * - export cache invalidation
 * - preview regeneration
 */

/* ==================================
   COMMIT + RECOMPUTE
================================== */

/**
 * Commit canonical value and resolve
 * runtime dirty field propagation.
 */
export async function commitAndRecompute(
  viewerState,
  fieldId,
  value,
  options = {}
)
{
  const {

    hasFormLoaded,
    rerender

  } = options;

  /* ----------------------------------
     FORM LOADED GUARD
  ---------------------------------- */

  if (

    typeof hasFormLoaded ===
      "function" &&

    !hasFormLoaded()
  )
  {
    return {
      dirtyFields: []
    };
  }

  try
  {
    console.group(
      "[runtime] commitAndRecompute"
    );

    console.log({

      fieldId,
      value
    });

    /* ----------------------------------
       COMMIT
    ---------------------------------- */

    const commitResult =
      await commit(

        viewerState,

        fieldId,

        value
      );

    /* ----------------------------------
       ACTIVE FIELD TRACKING
    ---------------------------------- */

    if (!viewerState.ui)
    {
      viewerState.ui = {};
    }

    viewerState.ui.activeFieldId =
      fieldId;

    /* ----------------------------------
       DIRTY FIELD COLLECTION

       IMPORTANT:
       Incremental rendering currently
       invalidates:
       - source field
       - all computed outputs

       FUTURE:
       Dependency graph propagation
       will narrow this set.
    ---------------------------------- */

    const dirtyFields =
      new Set();

    /* ----------------------------------
       SOURCE FIELD
    ---------------------------------- */

    dirtyFields.add(
      fieldId
    );

    /* ----------------------------------
       COMPUTED FIELDS
    ---------------------------------- */

    const computed =
      viewerState.form
        ?.computed || {};

    for (
      const id of
      Object.keys(computed)
    )
    {
      dirtyFields.add(id);
    }

    /* ----------------------------------
       RESULT
    ---------------------------------- */

    const result = {

      ...commitResult,

      dirtyFields:
        Array.from(
          dirtyFields
        )
    };

    console.log(
      "[runtime] dirty fields",
      result.dirtyFields
    );

    /* ----------------------------------
       FULL RERENDER FALLBACK

       IMPORTANT:
       Reserved for:
       - layout invalidation
       - pagination changes
       - schema invalidation
    ---------------------------------- */

    if (

      result.requiresFullRerender &&

      typeof rerender ===
        "function"
    )
    {
      console.log(
        "[runtime] full rerender requested"
      );

      await rerender();
    }

    console.groupEnd();

    return result;
  }

  catch (err)
  {
    console.error(
      "[runtime] recompute failed",
      err
    );

    return {

      valid: false,

      dirtyFields: []
    };
  }
}
