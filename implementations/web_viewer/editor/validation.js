// implementations/web_viewer/editor/validation.js

/**
 * Viewer-side field validation.
 *
 * Responsibilities:
 * - validate user-entered values
 * - enforce schema constraints
 * - provide lightweight validation feedback
 *
 * IMPORTANT:
 * This validation layer operates on:
 *
 *   canonical schema fields
 *
 * IMPORTANT:
 * Validation intentionally returns
 * structured result objects instead of
 * throwing exceptions.
 *
 * Result format:
 *
 *   {
 *     valid: boolean,
 *     error?: string
 *   }
 */

/**
 * Validate field value against schema definition.
 */
export function validateField(
  field,
  value
)
{
  /* ----------------------------------
     EMPTY VALUE HANDLING
  ---------------------------------- */

  if (
    value === undefined ||
    value === null ||
    value === ""
  )
  {
    if (field.required)
    {
      return fail("required");
    }

    return ok();
  }

  /* ----------------------------------
     TYPE VALIDATION
  ---------------------------------- */

  switch (field.type)
  {
    /* ------------------------------
       STRING
    ------------------------------ */

    case "string":
    {
      if (typeof value !== "string")
      {
        return fail("must be a string");
      }

      if (
        field.maxLength &&
        value.length > field.maxLength
      )
      {
        return fail(
          `max length is ${field.maxLength}`
        );
      }

      return ok();
    }

    /* ------------------------------
       NUMBER
    ------------------------------ */

    case "number":
    {
      if (
        typeof value !== "number" ||
        Number.isNaN(value)
      )
      {
        return fail("must be a number");
      }

      if (
        field.min !== undefined &&
        value < field.min
      )
      {
        return fail(
          `must be ≥ ${field.min}`
        );
      }

      if (
        field.max !== undefined &&
        value > field.max
      )
      {
        return fail(
          `must be ≤ ${field.max}`
        );
      }

      return ok();
    }

    /* ------------------------------
       BOOLEAN
    ------------------------------ */

    case "boolean":
    {
      if (typeof value !== "boolean")
      {
        return fail("must be boolean");
      }

      return ok();
    }

    /* ------------------------------
       SELECTION
    ------------------------------ */

    case "selection":
    {
      if (typeof value !== "string")
      {
        return fail("must be a string");
      }

      if (
        field.options &&
        !field.options.includes(value)
      )
      {
        return fail("invalid option");
      }

      return ok();
    }

    /* ------------------------------
       DATE
    ------------------------------ */

    case "date":
    {
      if (typeof value !== "string")
      {
        return fail(
          "must be a string (ISO date)"
        );
      }

      if (
        !/^\d{4}-\d{2}-\d{2}$/
          .test(value)
      )
      {
        return fail(
          "must be YYYY-MM-DD"
        );
      }

      return ok();
    }

    /* ------------------------------
       SIGNATURE
    ------------------------------ */

    case "signature":
    {
      if (
        typeof value !== "object" ||
        value.type !== "svg" ||
        typeof value.value !== "string"
      )
      {
        return fail(
          "must be { type: 'svg', value: string }"
        );
      }

      return ok();
    }

    /* ------------------------------
       UNSUPPORTED TYPE
    ------------------------------ */

    default:
    {
      return fail(
        `unsupported field type: ${field.type}`
      );
    }
  }
}

/* ==================================
   VALIDATION HELPERS
================================== */

/**
 * Successful validation result.
 */
function ok()
{
  return {
    valid: true
  };
}

/**
 * Failed validation result.
 */
function fail(error)
{
  return {
    valid: false,
    error
  };
}
