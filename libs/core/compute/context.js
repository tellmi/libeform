// libs/core/compute/context.js

/**
 * Formula evaluation context helpers.
 *
 * Responsibilities:
 * - resolve canonical field values
 * - normalize numeric runtime access
 * - reject invalid numeric values
 * - provide deterministic evaluation inputs
 *
 * IMPORTANT:
 * Formula evaluation intentionally treats:
 * - undefined
 * - null
 * - empty string
 * - NaN
 *
 * as:
 *
 *   undefined
 *
 * This prevents unstable arithmetic propagation.
 */

/* ==================================
   VALUE RESOLUTION
================================== */

/**
 * Resolve canonical numeric field value.
 *
 * Returns:
 * - normalized number
 * - undefined for invalid values
 */
export function resolveValue(
  data,
  id
)
{
  const value =
    data[id];

  /* ----------------------------------
     EMPTY VALUE

     IMPORTANT:
     Empty runtime values do NOT
     participate in computation.
  ---------------------------------- */

  if (

    value === undefined ||

    value === null ||

    value === ""
  )
  {
    return undefined;
  }

  /* ----------------------------------
     NUMERIC NORMALIZATION
  ---------------------------------- */

  const num =
    Number(value);

  /* ----------------------------------
     INVALID NUMBER

     IMPORTANT:
     NaN must never propagate into:
     - formulas
     - chained computations
  ---------------------------------- */

  if (
    Number.isNaN(num)
  )
  {
    return undefined;
  }

  return num;
}
