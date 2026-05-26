// libs/core/sanitize/sanitize_data.js

/**
 * Generic data sanitization.
 *
 * Responsibilities:
 * - remove unsafe object keys
 * - remove unsupported values
 * - normalize invalid primitives
 * - protect against recursive depth abuse
 *
 * IMPORTANT:
 * This module intentionally remains:
 * - schema-agnostic
 * - UI-agnostic
 * - compute-agnostic
 *
 * IMPORTANT:
 * Sanitization does NOT:
 * - validate semantics
 * - normalize runtime structures
 * - enforce schema rules
 */

/* ==================================
   SECURITY LIMITS
================================== */

/**
 * Unsafe prototype mutation keys.
 */
const FORBIDDEN_KEYS = new Set([

  "__proto__",

  "constructor",

  "prototype"
]);

/**
 * Maximum recursion depth.
 *
 * Prevents:
 * - recursive payload abuse
 * - cyclic deep traversal attacks
 */
const MAX_DEPTH = 100;

/* ==================================
   PUBLIC API
================================== */

/**
 * Sanitize arbitrary runtime data.
 */
export function sanitizeData(
  input,
  ctx = {}
)
{
  return sanitizeValue(

    input,

    0,

    ctx
  );
}

/* ==================================
   VALUE SANITIZER
================================== */

/**
 * Recursively sanitize runtime values.
 */
function sanitizeValue(
  value,
  depth,
  ctx
)
{
  /* ----------------------------------
     DEPTH PROTECTION
  ---------------------------------- */

  if (depth > MAX_DEPTH)
  {
    ctx.reporter?.report({

      type:
        "data",

      file:
        ctx.file ||
        "data",

      category:
        "depth-limit",

      securityImpact:
        "suspicious",

      severity:
        "warning",

      action:
        "removed",

      message:
        "Maximum recursion depth exceeded"
    });

    return undefined;
  }

  /* ----------------------------------
     NULL
  ---------------------------------- */

  if (value === null)
  {
    return null;
  }

  /* ----------------------------------
     STRING
  ---------------------------------- */

  if (
    typeof value === "string"
  )
  {
    return value;
  }

  /* ----------------------------------
     NUMBER

     IMPORTANT:
     Non-finite numbers are normalized.
  ---------------------------------- */

  if (
    typeof value === "number"
  )
  {
    if (!Number.isFinite(value))
    {
      ctx.reporter?.report({

        type:
          "data",

        file:
          ctx.file ||
          "data",

        category:
          "non-finite-number",

        securityImpact:
          "suspicious",

        severity:
          "warning",

        action:
          "rewritten",

        fragment:
          String(value),

        message:
          "Non-finite number normalized to null"
      });

      return null;
    }

    return value;
  }

  /* ----------------------------------
     BOOLEAN
  ---------------------------------- */

  if (
    typeof value === "boolean"
  )
  {
    return value;
  }

  /* ----------------------------------
     ARRAY
  ---------------------------------- */

  if (Array.isArray(value))
  {
    const cleanArray = [];

    for (const item of value)
    {
      const sanitized =
        sanitizeValue(

          item,

          depth + 1,

          ctx
        );

      /* ------------------------------
         DROP INVALID VALUES
      ------------------------------ */

      if (sanitized !== undefined)
      {
        cleanArray.push(
          sanitized
        );
      }
    }

    return cleanArray;
  }

  /* ----------------------------------
     OBJECT
  ---------------------------------- */

  if (

    value &&

    typeof value === "object"
  )
  {
    const cleanObject = {};

    for (const key of Object.keys(value))
    {
      /* ------------------------------
         REMOVE UNSAFE KEYS
      ------------------------------ */

      if (!isSafeKey(key))
      {
        ctx.reporter?.report({

          type:
            "data",

          file:
            ctx.file ||
            "data",

          category:
            "unsafe-key",

          securityImpact:
            "dangerous",
        
          severity:
            "critical",

          action:
            "removed",

          fragment:
            key,

          message:
            "Unsafe object key removed"
        });

        continue;
      }

      const sanitized =
        sanitizeValue(

          value[key],

          depth + 1,

          ctx
        );

      /* ------------------------------
         DROP INVALID VALUES
      ------------------------------ */

      if (sanitized !== undefined)
      {
        cleanObject[key] =
          sanitized;
      }
    }

    return cleanObject;
  }

  /* ----------------------------------
     UNSUPPORTED TYPES

     Examples:
     - functions
     - symbols
     - bigint
     - DOM nodes
  ---------------------------------- */

  ctx.reporter?.report({

    type:
      "data",

    file:
      ctx.file ||
      "data",

    category:
      "unsupported-type",

    securityImpact:
      "suspicious",
        
    severity:
      "warning",

    action:
      "removed",

    fragment:
      typeof value,

    message:
      "Unsupported runtime value removed"
  });

  return undefined;
}

/* ==================================
   HELPERS
================================== */

/**
 * Validate object key safety.
 *
 * Prevents:
 * - prototype pollution
 * - constructor mutation
 */
function isSafeKey(
  key
)
{
  return (

    typeof key === "string" &&

    !FORBIDDEN_KEYS.has(key)
  );
}
