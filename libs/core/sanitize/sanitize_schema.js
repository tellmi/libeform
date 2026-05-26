// libs/core/sanitize/sanitize_schema.js

/**
 * Canonical schema sanitization.
 *
 * Responsibilities:
 * - remove unsafe keys
 * - sanitize recursive structures
 * - stabilize schema shape
 * - sanitize field/group registries
 *
 * IMPORTANT:
 * Canonical schema format:
 *
 *   schema.fields[fieldId]
 *
 * NEVER:
 * - array-based field assumptions
 *
 * IMPORTANT:
 * This module intentionally preserves
 * canonical schema structure while removing:
 * - unsafe keys
 * - invalid recursive values
 * - unsupported runtime values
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
 * - pathological schema nesting
 */
const MAX_DEPTH = 50;

/* ==================================
   PUBLIC API
================================== */

/**
 * Sanitize canonical schema structure.
 */
export function sanitizeSchema(
  input,
  ctx = {}
)
{
  const clean =
    sanitizeValue(

      input,

      0,

      ctx
    );

  /* ----------------------------------
     INVALID ROOT
  ---------------------------------- */

  if (

    !clean ||

    typeof clean !== "object"
  )
  {
    ctx.reporter?.report({

      type:
        "schema",
  
      file:
        ctx.file ||
        "schema",

      category:
        "invalid-schema-root",

      securityImpact:
        "clean",
 
      severity:
        "warning",

      action:
        "rewritten",

      message:
        "Invalid schema root replaced with empty schema"
    });

    return {

      fields: {},

      groups: {}
    };
  }

  /* ----------------------------------
     NORMALIZE ROOT STRUCTURE
  ---------------------------------- */

  return {

    fields:
      sanitizeFields(

        clean.fields,

        ctx
      ),

    groups:
      sanitizeGroups(

        clean.groups,

        ctx
      )
  };
}

/* ==================================
   GENERIC VALUE SANITIZER
================================== */

/**
 * Recursively sanitize arbitrary values.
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
        "schema",
  
      file:
        ctx.file ||
        "schema",

      category:
        "depth-limit",

      securityImpact:
        "suspicious",
 
      severity:
        "warning",

      action:
        "removed",

      message:
        "Maximum schema recursion depth exceeded"
    });

    return undefined;
  }

  /* ----------------------------------
     PRIMITIVES
  ---------------------------------- */

  if (

    value === null ||

    typeof value === "string" ||

    typeof value === "boolean"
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
        "schema",
  
        file:
          ctx.file ||
          "schema",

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
          "Non-finite schema number normalized to null"
      });

      return null;
    }

    return value;
  }

  /* ----------------------------------
     ARRAY
  ---------------------------------- */

  if (Array.isArray(value))
  {
    return value

      .map((v) =>
        sanitizeValue(

          v,

          depth + 1,

          ctx
        )
      )

      .filter(
        (v) =>
          v !== undefined
      );
  }

  /* ----------------------------------
     OBJECT
  ---------------------------------- */

  if (

    value &&

    typeof value === "object"
  )
  {
    const obj = {};

    for (const key of Object.keys(value))
    {
      /* ------------------------------
         REMOVE UNSAFE KEYS
      ------------------------------ */

      if (!isSafeKey(key))
      {
        ctx.reporter?.report({

          type:
           "schema",
  
          file:
            ctx.file ||
            "schema",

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
            "Unsafe schema key removed"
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
        obj[key] =
          sanitized;
      }
    }

    return obj;
  }

  /* ----------------------------------
     UNSUPPORTED VALUES
  ---------------------------------- */

  ctx.reporter?.report({

    type:
      "schema",
  
    file:
      ctx.file ||
      "schema",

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
      "Unsupported schema value removed"
  });

  return undefined;
}

/* ==================================
   SAFE KEY VALIDATION
================================== */

/**
 * Validate object key safety.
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

/* ==================================
   FIELD SANITIZATION

   IMPORTANT:
   Canonical schema format:

     fields[fieldId]

   NEVER:
   - array-based field assumptions
================================== */

/**
 * Sanitize field registry.
 */
function sanitizeFields(
  fields,
  ctx
)
{
  if (

    !fields ||

    typeof fields !== "object" ||

    Array.isArray(fields)
  )
  {
    ctx.reporter?.report({

      type:
        "schema",
  
      file:
        ctx.file ||
        "schema",

      category:
        "invalid-fields-registry",

      securityImpact:
        "clean",
 
      severity:
        "warning",

      action:
        "rewritten",

      message:
        "Invalid field registry replaced with empty registry"
    });

    return {};
  }

  const cleanFields = {};

  for (const key of Object.keys(fields))
  {
    /* ------------------------------
       SAFE KEY VALIDATION
    ------------------------------ */

    if (!isSafeKey(key))
    {
      ctx.reporter?.report({

        type:
          "schema",
  
        file:
          ctx.file ||
          "schema",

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
          "Unsafe field registry key removed"
      });

      continue;
    }

    const field =
      sanitizeField(

        fields[key],

        ctx
      );

    if (field)
    {
      cleanFields[key] =
        field;
    }
  }

  return cleanFields;
}

/**
 * Sanitize individual field definition.
 */
function sanitizeField(
  field,
  ctx
)
{
  if (

    !field ||

    typeof field !== "object"
  )
  {
    ctx.reporter?.report({

      type:
        "schema",
  
      file:
        ctx.file ||
        "schema",

      category:
        "invalid-field",

      securityImpact:
        "clean",
 
      severity:
        "warning",

      action:
        "removed",

      message:
        "Invalid field definition removed"
    });

    return null;
  }

  const clean =
    sanitizeValue(

      field,

      0,

      ctx
    );

  if (

    !clean ||

    typeof clean !== "object"
  )
  {
    ctx.reporter?.report({

      type:
        "schema",
  
      file:
        ctx.file ||
        "schema",

      category:
        "invalid-field",

      securityImpact:
        "clean",
 
      severity:
        "warning",

      action:
        "removed",

      message:
        "Invalid sanitized field removed"
    });

    return null;
  }

  /* ----------------------------------
     IMPORTANT:
     Preserve canonical field structure.

     Recursive sanitization already:
     - removes unsafe keys
     - sanitizes arrays
     - sanitizes nested objects

     Reconstructing fields risks:
     - losing schema properties
     - corrupting canonical shape
     - dropping selection options
  ---------------------------------- */

  return clean;
}

/* ==================================
   GROUP SANITIZATION
================================== */

/**
 * Sanitize group registry.
 */
function sanitizeGroups(
  groups,
  ctx
)
{
  /* ------------------------------
     OPTIONAL REGISTRY
  ------------------------------ */

  if (
    groups === undefined
  )
  {
    return {};
  }

  /* ------------------------------
     INVALID REGISTRY
  ------------------------------ */

  if (

    groups === null ||

    typeof groups !== "object" ||

    Array.isArray(groups)
  )
  {
    ctx.reporter?.report({

      type:
        "schema",
  
      file:
        ctx.file ||
        "schema",

      category:
        "invalid-groups-registry",

      securityImpact:
        "clean",
 
      severity:
        "warning",

      action:
        "rewritten",

      message:
        "Invalid group registry replaced with empty registry"
    });

    return {};
  }

  const cleanGroups = {};

  for (const key of Object.keys(groups))
  {
    /* ------------------------------
       SAFE KEY VALIDATION
    ------------------------------ */

    if (!isSafeKey(key))
    {
      ctx.reporter?.report({

        type:
          "schema",
  
        file:
          ctx.file ||
          "schema",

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
          "Unsafe group registry key removed"
      });

      continue;
    }

    const group =
      sanitizeGroup(

        groups[key],

        ctx
      );

    if (group)
    {
      cleanGroups[key] =
        group;
    }
  }

  return cleanGroups;
}

/**
 * Sanitize individual group definition.
 */
function sanitizeGroup(
  group,
  ctx
)
{
  if (

    !group ||

    typeof group !== "object"
  )
  {
    ctx.reporter?.report({

       type:
         "schema",
  
      file:
        ctx.file ||
        "schema",

      category:
        "invalid-group",

      securityImpact:
        "clean",
 
      severity:
        "warning",

      action:
        "removed",

      message:
        "Invalid group definition removed"
    });

    return null;
  }

  const clean =
    sanitizeValue(

      group,

      0,

      ctx
    );

  if (

    !clean ||

    typeof clean !== "object"
  )
  {
    ctx.reporter?.report({

      type:
        "schema",
  
      file:
        ctx.file ||
        "schema",

      category:
        "invalid-group",

      securityImpact:
        "clean",
 
      severity:
        "warning",

      action:
        "removed",

      message:
        "Invalid sanitized group removed"
    });

    return null;
  }

  /* ----------------------------------
     NORMALIZE GROUP STRUCTURE
  ---------------------------------- */

  return {

    type:
      "array",

    fields:

      typeof clean.fields ===
        "object" &&

      !Array.isArray(
        clean.fields
      )

        ? clean.fields

        : {}
  };
}
