// libs/runtime/input/sliderInput.js

/**
 * Slider input normalization helpers.
 *
 * Responsibilities:
 * - normalize slider values
 * - clamp numeric ranges
 * - apply deterministic stepping
 * - convert between ratios and values
 *
 * IMPORTANT:
 * Slider runtime values are always numeric.
 *
 * IMPORTANT:
 * This module must remain:
 * - UI-agnostic
 * - rendering-agnostic
 * - side-effect free
 */

/* ==================================
   CLAMP SLIDER VALUE
================================== */

/**
 * Clamp numeric value into
 * deterministic slider bounds.
 */
export function clampSliderValue(
  value,
  min,
  max
)
{
  return Math.max(

    min,

    Math.min(
      max,
      value
    )
  );
}

/* ==================================
   NORMALIZE SLIDER VALUE
================================== */

/**
 * Normalize arbitrary slider input.
 *
 * Responsibilities:
 * - numeric conversion
 * - range clamping
 * - deterministic stepping
 *
 * IMPORTANT:
 * Invalid values resolve to:
 *   min
 */
export function normalizeSliderValue(
  value,
  {
    min = 0,
    max = 100,
    step = 1
  } = {}
)
{
  let numeric =
    Number(value);

  /* ----------------------------------
     INVALID INPUT
  ---------------------------------- */

  if (
    Number.isNaN(numeric)
  )
  {
    numeric = min;
  }

  /* ----------------------------------
     CLAMP BEFORE STEP
  ---------------------------------- */

  numeric =
    clampSliderValue(

      numeric,

      min,

      max
    );

  /* ----------------------------------
     APPLY STEP
  ---------------------------------- */

  numeric =
    Math.round(
      numeric / step
    ) * step;

  /* ----------------------------------
     FINAL CLAMP
  ---------------------------------- */

  return clampSliderValue(

    numeric,

    min,

    max
  );
}

/* ==================================
   RATIO → VALUE
================================== */

/**
 * Convert normalized ratio
 * into canonical slider value.
 *
 * Ratio range:
 *   0 → 1
 */
export function sliderRatioToValue(
  ratio,
  {
    min = 0,
    max = 100,
    step = 1
  } = {}
)
{
  /* ----------------------------------
     NORMALIZE RATIO
  ---------------------------------- */

  ratio =
    clampSliderValue(

      ratio,

      0,

      1
    );

  /* ----------------------------------
     INTERPOLATE VALUE
  ---------------------------------- */

  const value =

    min +

    ratio * (
      max - min
    );

  return normalizeSliderValue(
    value,
    {
      min,
      max,
      step
    }
  );
}

/* ==================================
   VALUE → RATIO
================================== */

/**
 * Convert slider value into
 * normalized ratio:
 *
 *   0 → 1
 */
export function sliderValueToRatio(
  value,
  {
    min = 0,
    max = 100
  } = {}
)
{
  const normalized =
    normalizeSliderValue(
      value,
      {
        min,
        max
      }
    );

  /* ----------------------------------
     INVALID RANGE
  ---------------------------------- */

  if (max <= min)
  {
    return 0;
  }

  return (

    normalized - min

  ) / (

    max - min
  );
}
