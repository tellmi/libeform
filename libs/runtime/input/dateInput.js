// viewer/handlers/dateInput.js

/**
 * Date input normalization and formatting helpers.
 *
 * Responsibilities:
 * - normalize user-entered date formats
 * - format canonical ISO dates
 * - apply interactive input masks
 * - validate deterministic calendar dates
 *
 * IMPORTANT:
 * Canonical date format:
 *
 *   YYYY-MM-DD
 *
 * IMPORTANT:
 * This module must remain:
 * - UI-lightweight
 * - deterministic
 * - side-effect minimal
 */

/* ==================================
   REGEX DEFINITIONS
================================== */

/**
 * Canonical ISO date:
 * YYYY-MM-DD
 */
const ISO_RE =
  /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Display format:
 * DD.MM.YYYY
 */
const DISPLAY_RE =
  /^(\d{2})\.(\d{2})\.(\d{4})$/;

/**
 * Compact numeric format:
 * DDMMYYYY
 */
const DIGITS_RE =
  /^\d{8}$/;

/* ==================================
   NORMALIZE → ISO
================================== */

/**
 * Normalize supported date formats
 * into canonical ISO format:
 *
 *   YYYY-MM-DD
 *
 * Supported input:
 * - YYYY-MM-DD
 * - DD.MM.YYYY
 * - DDMMYYYY
 *
 * IMPORTANT:
 * Invalid input returns:
 *   ""
 */
export function normalizeDate(
  value
)
{
  /* ----------------------------------
     NULLISH INPUT
  ---------------------------------- */

  if (

    value === undefined ||

    value === null
  )
  {
    return "";
  }

  value =
    String(value)
      .trim();

  if (!value)
  {
    return "";
  }

  /* ----------------------------------
     ISO INPUT
  ---------------------------------- */

  let match =
    value.match(ISO_RE);

  if (match)
  {
    const [

      ,

      yyyy,

      mm,

      dd

    ] = match;

    return buildISO(

      dd,

      mm,

      yyyy
    );
  }

  /* ----------------------------------
     DDMMYYYY
  ---------------------------------- */

  if (
    DIGITS_RE.test(value)
  )
  {
    return buildISO(

      value.slice(0, 2),

      value.slice(2, 4),

      value.slice(4)
    );
  }

  /* ----------------------------------
     DD.MM.YYYY
  ---------------------------------- */

  match =
    value.match(
      DISPLAY_RE
    );

  if (match)
  {
    const [

      ,

      dd,

      mm,

      yyyy

    ] = match;

    return buildISO(

      dd,

      mm,

      yyyy
    );
  }

  /* ----------------------------------
     INVALID INPUT
  ---------------------------------- */

  return "";
}

/* ==================================
   DISPLAY FORMAT
================================== */

/**
 * Convert canonical ISO format into:
 *
 *   DD.MM.YYYY
 *
 * IMPORTANT:
 * Non-ISO values are preserved unchanged.
 */
export function formatDateForDisplay(
  value
)
{
  if (

    value === undefined ||

    value === null
  )
  {
    return "";
  }

  value =
    String(value);

  if (!value)
  {
    return "";
  }

  const match =
    value.match(ISO_RE);

  /* ----------------------------------
     PRESERVE NON-ISO INPUT
  ---------------------------------- */

  if (!match)
  {
    return value;
  }

  const [

    ,

    yyyy,

    mm,

    dd

  ] = match;

  return `${dd}.${mm}.${yyyy}`;
}

/* ==================================
   INPUT MASK
================================== */

/**
 * Apply DD.MM.YYYY input formatting.
 *
 * IMPORTANT:
 * This performs formatting only.
 *
 * IMPORTANT:
 * Cursor position is preserved.
 */
export function applyDateMask(
  input,
  onComplete
)
{
  let completed =
    false;

  input.addEventListener(

    "input",

    () =>
    {
      const digits =
        input.value
          .replace(/\D/g, "")
          .slice(0, 8);

      let formatted =
        digits;

      /* ------------------------------
         DD.MM
      ------------------------------ */

      if (digits.length > 2)
      {
        formatted =
          `${digits.slice(0, 2)}.${digits.slice(2)}`;
      }

      /* ------------------------------
         DD.MM.YYYY
      ------------------------------ */

      if (digits.length > 4)
      {
        formatted =
          `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4)}`;
      }

      const previousLength =
        input.value.length;

      const previousPos =
        input.selectionStart || 0;

      input.value =
        formatted;

      /* ------------------------------
         CURSOR POSITION
      ------------------------------ */

      const delta =
        formatted.length -
        previousLength;

      const nextPos =
        Math.max(
          0,
          previousPos + delta
        );

      requestAnimationFrame(
        () =>
        {
          input.setSelectionRange(

            nextPos,

            nextPos
          );
        }
      );

      /* ------------------------------
         COMPLETE CALLBACK
      ------------------------------ */

      if (

        digits.length === 8 &&

        !completed
      )
      {
        completed = true;

        onComplete?.();
      }

      /* ------------------------------
         RESET COMPLETION
      ------------------------------ */

      if (digits.length < 8)
      {
        completed = false;
      }
    }
  );
}

/* ==================================
   BUILD ISO DATE
================================== */

/**
 * Build canonical ISO date.
 *
 * Returns:
 * - YYYY-MM-DD
 * - "" if invalid
 */
function buildISO(
  dd,
  mm,
  yyyy
)
{
  if (
    !isValidDateParts(
      dd,
      mm,
      yyyy
    )
  )
  {
    return "";
  }

  return `${yyyy}-${mm}-${dd}`;
}

/* ==================================
   DATE VALIDATION
================================== */

/**
 * Deterministic calendar validation.
 *
 * IMPORTANT:
 * Includes real calendar validation
 * using native Date normalization.
 */
function isValidDateParts(
  dd,
  mm,
  yyyy
)
{
  const d =
    Number(dd);

  const m =
    Number(mm);

  const y =
    Number(yyyy);

  /* ----------------------------------
     NUMERIC VALIDATION
  ---------------------------------- */

  if (

    Number.isNaN(d) ||

    Number.isNaN(m) ||

    Number.isNaN(y)
  )
  {
    return false;
  }

  /* ----------------------------------
     YEAR RANGE
  ---------------------------------- */

  if (

    y < 1000 ||

    y > 9999
  )
  {
    return false;
  }

  /* ----------------------------------
     MONTH RANGE
  ---------------------------------- */

  if (

    m < 1 ||

    m > 12
  )
  {
    return false;
  }

  /* ----------------------------------
     DAY RANGE
  ---------------------------------- */

  if (

    d < 1 ||

    d > 31
  )
  {
    return false;
  }

  /* ----------------------------------
     REAL CALENDAR VALIDATION
  ---------------------------------- */

  const date =
    new Date(
      y,
      m - 1,
      d
    );

  return (

    date.getFullYear() === y &&

    date.getMonth() === m - 1 &&

    date.getDate() === d
  );
}
