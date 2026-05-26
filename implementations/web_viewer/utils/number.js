// implementations/web_viewer/utils/number.js

/**
 * Localized number parsing utilities.
 *
 * Responsibilities:
 * - normalize localized numeric input
 * - support flexible decimal separators
 * - preserve invalid user input safely
 *
 * IMPORTANT:
 * This parser intentionally supports:
 * - European number formats
 * - US/UK number formats
 * - mixed thousands separators
 *
 * Supported examples:
 * - 1,234.56
 * - 1.234,56
 * - 1234.56
 * - 1234,56
 *
 * IMPORTANT:
 * Invalid numeric input is returned
 * unchanged instead of throwing errors.
 */

/* ==================================
   FLEXIBLE NUMBER PARSER
================================== */

/**
 * Parse localized numeric input safely.
 */
export function parseNumberFlexible(
  input
)
{
  /* ----------------------------------
     PASS THROUGH NON-STRINGS
  ---------------------------------- */

  if (
    typeof input !== "string"
  )
  {
    return input;
  }

  let value =
    input.trim();

  /* ----------------------------------
     DETECT DECIMAL SEPARATOR

     Strategy:
     - last separator wins
  ---------------------------------- */

  const lastDot =
    value.lastIndexOf(".");

  const lastComma =
    value.lastIndexOf(",");

  let decimalSeparator =
    null;

  if (lastDot > lastComma)
  {
    decimalSeparator = ".";
  }

  else if (
    lastComma > lastDot
  )
  {
    decimalSeparator = ",";
  }

  /* ----------------------------------
     NORMALIZE THOUSANDS SEPARATORS
  ---------------------------------- */

  if (decimalSeparator)
  {
    const thousandsSeparator =

      decimalSeparator === "."
        ? ","
        : ".";

    value =
      value.replace(

        new RegExp(
          `\\${thousandsSeparator}`,
          "g"
        ),

        ""
      );

    /* ------------------------------
       NORMALIZE DECIMAL SEPARATOR
    ------------------------------ */

    if (
      decimalSeparator === ","
    )
    {
      value =
        value.replace(
          ",",
          "."
        );
    }
  }

  /* ----------------------------------
     PARSE NUMBER
  ---------------------------------- */

  const parsed =
    Number(value);

  /* ----------------------------------
     INVALID INPUT

     IMPORTANT:
     Preserve original input instead of:
     - throwing
     - coercing
     - silently replacing
  ---------------------------------- */

  if (
    Number.isNaN(parsed)
  )
  {
    return input;
  }

  return parsed;
}
