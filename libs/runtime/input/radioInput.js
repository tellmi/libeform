// libs/runtime/input/radioInput.js

/**
 * Radio input runtime helpers.
 *
 * Responsibilities:
 * - normalize radio option values
 * - support deterministic navigation
 * - resolve canonical radio semantics
 *
 * IMPORTANT:
 * Radio fields may represent:
 * - strings
 * - numeric values
 *
 * Canonical values are normalized
 * according to schema field types.
 *
 * IMPORTANT:
 * This module must remain:
 * - UI-agnostic
 * - rendering-agnostic
 * - side-effect free
 */

/* ==================================
   NORMALIZE RADIO VALUE
================================== */

/**
 * Normalize radio value according
 * to canonical field semantics.
 *
 * Number fields:
 * - convert to Number
 * - invalid values become null
 *
 * All other fields:
 * - normalize to string
 */
export function normalizeRadioValue(
  value,
  field
)
{
  /* ----------------------------------
     NO FIELD CONTEXT
  ---------------------------------- */

  if (!field)
  {
    return value;
  }

  /* ----------------------------------
     NUMERIC RADIO VALUES
  ---------------------------------- */

  if (
    field.type === "number"
  )
  {
    const numeric =
      Number(value);

    return Number.isNaN(
      numeric
    )
      ? null
      : numeric;
  }

  /* ----------------------------------
     DEFAULT STRING SEMANTICS
  ---------------------------------- */

  if (

    value === undefined ||

    value === null
  )
  {
    return "";
  }

  return String(value);
}

/* ==================================
   NEXT RADIO INDEX
================================== */

/**
 * Resolve next cyclic radio index.
 *
 * IMPORTANT:
 * Navigation wraps deterministically.
 */
export function getNextRadioIndex(
  currentIndex,
  length
)
{
  if (

    !Number.isInteger(length) ||

    length <= 0
  )
  {
    return 0;
  }

  return (
    currentIndex + 1
  ) % length;
}

/* ==================================
   PREVIOUS RADIO INDEX
================================== */

/**
 * Resolve previous cyclic radio index.
 *
 * IMPORTANT:
 * Navigation wraps deterministically.
 */
export function getPreviousRadioIndex(
  currentIndex,
  length
)
{
  if (

    !Number.isInteger(length) ||

    length <= 0
  )
  {
    return 0;
  }

  return (

    currentIndex -
    1 +
    length

  ) % length;
}

/* ==================================
   RESOLVE OPTION VALUE
================================== */

/**
 * Resolve canonical radio option value
 * from SVG/runtime node metadata.
 */
export function resolveRadioOptionValue(
  node,
  field
)
{
  if (!node)
  {
    return null;
  }

  const value =
    node.getAttribute(
      "data-eform-value"
    );

  return normalizeRadioValue(
    value,
    field
  );
}
