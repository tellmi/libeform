// libs/runtime/input/checkboxInput.js

/**
 * Checkbox input normalization helpers.
 *
 * Responsibilities:
 * - normalize arbitrary checkbox input
 * - guarantee canonical boolean values
 * - provide deterministic toggle behaviour
 *
 * IMPORTANT:
 * Runtime checkbox values are canonicalized
 * into strict booleans only.
 *
 * IMPORTANT:
 * This module must remain:
 * - UI-agnostic
 * - rendering-agnostic
 * - side-effect free
 */

/* ==================================
   NORMALIZE CHECKBOX VALUE
================================== */

/**
 * Normalize arbitrary value into
 * canonical boolean state.
 *
 * Accepted truthy values:
 * - true
 * - "true"
 * - 1
 * - "1"
 *
 * Everything else resolves to false.
 */
export function normalizeCheckboxValue(
  value
)
{
  if (

    value === true ||

    value === "true" ||

    value === 1 ||

    value === "1"
  )
  {
    return true;
  }

  return false;
}

/* ==================================
   TOGGLE CHECKBOX VALUE
================================== */

/**
 * Toggle canonical checkbox state.
 *
 * IMPORTANT:
 * Toggle always operates on normalized
 * boolean values first.
 */
export function toggleCheckboxValue(
  value
)
{
  return !normalizeCheckboxValue(
    value
  );
}
