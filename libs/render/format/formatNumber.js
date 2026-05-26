// libs/render/format/formatNumber.js

/**
 * Locale-aware numeric formatting.
 *
 * Responsibilities:
 * - format numeric values deterministically
 * - support locale-aware rendering
 * - provide stable fallback formatting
 *
 * IMPORTANT:
 * This module is rendering-only.
 *
 * IMPORTANT:
 * This module must NOT:
 * - mutate runtime state
 * - parse numeric input
 * - normalize values
 * - perform computations
 */

/* ==================================
   FORMAT NUMBER
================================== */

/**
 * Format numeric value for rendering.
 *
 * Returns original value if:
 * - value is not numeric
 *
 * Returns stringified fallback if:
 * - locale is missing
 * - locale formatting fails
 */
export function formatNumber(
  value,
  locale = null
)
{
  /* ----------------------------------
     NON-NUMERIC VALUES

     IMPORTANT:
     Preserve original value identity.
  ---------------------------------- */

  if (
    typeof value !== "number"
  )
  {
    return value;
  }

  /* ----------------------------------
     DETERMINISTIC FALLBACK

     IMPORTANT:
     Rendering must remain stable
     even without locale support.
  ---------------------------------- */

  if (!locale)
  {
    return String(value);
  }

  /* ----------------------------------
     LOCALE FORMATTING
  ---------------------------------- */

  try
  {
    return value.toLocaleString(
      locale
    );
  }

  catch
  {
    /* ------------------------------
       DETERMINISTIC FALLBACK
    ------------------------------ */

    return String(value);
  }
}
