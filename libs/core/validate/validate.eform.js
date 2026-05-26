// libs/core/validate/validate.eform.js

/**
 * Canonical validation stage.
 *
 * Responsibilities:
 * - validate canonical runtime structure
 * - collect validation errors/warnings
 * - enforce pipeline guarantees
 *
 * IMPORTANT:
 * Validation must NOT:
 * - sanitize runtime data
 * - normalize runtime structures
 * - compute derived values
 *
 * IMPORTANT:
 * Validation should avoid mutating
 * canonical runtime state.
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
   VALIDATION STEP
================================== */

/**
 * Validate canonical runtime state.
 */
export async function validateStep(
  state,
  ctx
)
{
  /* ----------------------------------
     STATE
  ---------------------------------- */

  if (!state)
  {
    ctx.errors?.push({

      code:
        "STATE_MISSING",

      message:
        "Canonical state missing."
    });

    return null;
  }

  debug(
    "[validateStep] start"
  );

  /* ----------------------------------
     SCHEMA
  ---------------------------------- */

  if (

    !state.schema ||

    typeof state.schema !==
      "object"
  )
  {
    ctx.errors?.push({

      code:
        "SCHEMA_INVALID",

      message:
        "Invalid schema structure."
    });
  }

  /* ----------------------------------
     DATA
  ---------------------------------- */

  if (

    !state.data ||

    typeof state.data !==
      "object"
  )
  {
    ctx.errors?.push({

      code:
        "DATA_INVALID",

      message:
        "Invalid data structure."
    });
  }

  /* ----------------------------------
     FORMULAS
  ---------------------------------- */

  if (

    state.formulas &&

    typeof state.formulas !==
      "object"
  )
  {
    ctx.errors?.push({

      code:
        "FORMULAS_INVALID",

      message:
        "Invalid formulas structure."
    });
  }

  /* ----------------------------------
     LAYOUT
  ---------------------------------- */

  if (

    state.layout &&

    !Array.isArray(
      state.layout
    )
  )
  {
    ctx.errors?.push({

      code:
        "LAYOUT_INVALID",

      message:
        "Invalid layout structure."
    });
  }

  /* ----------------------------------
     VALIDATION RESULT
  ---------------------------------- */

  if (ctx.errors?.length)
  {
    debug(
      "[validateStep] failed",
      ctx.errors
    );

    return null;
  }

  debug(
    "[validateStep] success"
  );

  return state;
}
