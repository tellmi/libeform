// libs/core/sanitize/sanitize_formulas.js

/* ==================================
   SHARED SANITATION LIMITS
================================== */
import {
  MAX_FRAGMENT_LENGTH
}
from "./sanitizeLimits.js";

/**
 * Formula registry sanitization.
 *
 * Responsibilities:
 * - remove unsafe keys
 * - remove invalid formulas
 * - enforce formula constraints
 * - restrict formula syntax
 *
 * IMPORTANT:
 * This module sanitizes ONLY:
 * - formula definitions
 * - formula registry structure
 *
 * IMPORTANT:
 * This module does NOT:
 * - validate semantic correctness
 * - parse formulas
 * - compute formulas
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

/* ==================================
   PUBLIC API
================================== */

/**
 * Sanitize formula registry.
 */
export function sanitizeFormulas(
  input,
  ctx = {}
)
{
  /* ----------------------------------
     INVALID INPUT
  ---------------------------------- */

  if (

    !input ||

    typeof input !== "object"
  )
  {
    ctx.reporter?.report({

      type:
        "formulas",
    
      file:
        ctx.file ||
        "formulas",

      category:
        "invalid-structure",

      severity:
        "warning",

      securityImpact:
        "suspicious",
      
      action:
        "rewritten",

      message:
        "Invalid formula registry replaced with empty registry"
    });

    return {};
  }

  /* ----------------------------------
     SUPPORT BOTH STRUCTURES

     Supported:
     - { formulas: {...} }
     - { ... }
  ---------------------------------- */

  const raw =

    input.formulas &&

    typeof input.formulas ===
      "object"

      ? input.formulas

      : input;

  const clean = {};

  /* ----------------------------------
     SANITIZE ENTRIES
  ---------------------------------- */

  for (const key of Object.keys(raw))
  {
    /* ------------------------------
       SAFE KEY VALIDATION
    ------------------------------ */

    if (!isSafeKey(key))
    {
      ctx.reporter?.report({
      
        type:
          "formulas",
        file:
          ctx.file ||
          "formulas",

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
          "Unsafe formula key removed"
      });

      continue;
    }

    const value =
      raw[key];

    /* ------------------------------
       STRING ONLY
    ------------------------------ */

    if (
      typeof value !== "string"
    )
    {
      ctx.reporter?.report({

        type:
          "formulas",
          
        file:
          ctx.file ||
          "formulas",

        category:
          "invalid-formula-type",

        securityImpact:
          "suspicious",
      
        severity:
          "warning",

        action:
          "removed",

        fragment:
          typeof value,

        message:
          "Non-string formula removed"
      });

      continue;
    }

    const trimmed =
      value.trim();

    /* ------------------------------
       EMPTY FORMULA
    ------------------------------ */

    if (!trimmed)
    {
      ctx.reporter?.report({
      
        type:
          "formulas",
          
        file:
          ctx.file ||
          "formulas",

        category:
          "empty-formula",

        securityImpact:
          "clean",
      
        severity:
          "warning",

        action:
          "removed",

        message:
          "Empty formula removed"
      });

      continue;
    }

    /* ------------------------------
       LENGTH LIMIT
    ------------------------------ */

    if (
      trimmed.length >
      MAX_FRAGMENT_LENGTH
    )
    {
      ctx.reporter?.report({
      
        type:
          "formulas",
          
        file:
          ctx.file ||
          "formulas",

        category:
          "formula-length-limit",

        securityImpact:
          "suspicious",
      
        severity:
          "warning",

        action:
          "removed",

        fragment:
          trimmed,

        message:
          "Oversized formula removed"
      });

      continue;
    }

    /* ------------------------------
       SAFE SYNTAX
    ------------------------------ */

    if (
      !isSafeFormula(trimmed)
    )
    {
      ctx.reporter?.report({
      
        type:
          "formulas",
          
        file:
          ctx.file ||
          "formulas",

        category:
          "unsafe-formula-syntax",

        securityImpact:
          "dangerous",
      
        severity:
          "critical",

        action:
          "removed",

        fragment:
          trimmed,

        message:
          "Unsafe formula syntax removed"
      });

      continue;
    }

    clean[key] =
      trimmed;
  }

  return clean;
}

/* ==================================
   HELPERS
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

/**
 * Validate restricted formula syntax.
 *
 * Allowed:
 * - letters
 * - digits
 * - underscore
 * - whitespace
 * - arithmetic operators
 * - parentheses
 * - commas
 * - dots
 *
 * IMPORTANT:
 * Formula syntax intentionally remains
 * highly restricted.
 */
function isSafeFormula(
  str
)
{
  return /^[a-zA-Z0-9_\s+\-*/%().,]*$/
    .test(str);
}
