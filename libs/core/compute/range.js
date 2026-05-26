// libs/core/compute/range.js

/**
 * Formula range expansion utilities.
 *
 * Responsibilities:
 * - expand canonical field ranges
 * - normalize range expressions
 * - preserve deterministic failures
 *
 * Supported example:
 *
 *   f1:f3
 *
 * becomes:
 *
 *   f1,f2,f3
 *
 * IMPORTANT:
 * Invalid ranges intentionally resolve to:
 *
 *   "undefined"
 *
 * instead of throwing runtime errors.
 *
 * This guarantees deterministic evaluation
 * failure handling downstream.
 */

/* ==================================
   RANGE EXPANSION
================================== */

/**
 * Expand canonical field ranges.
 */
export function expandRanges(
  expr
)
{
  /* ----------------------------------
     INVALID EXPRESSION
  ---------------------------------- */

  if (

    !expr ||

    typeof expr !== "string"
  )
  {
    return expr;
  }

  /* ----------------------------------
     RANGE REPLACEMENT

     Example:
       f1:f5
  ---------------------------------- */

  return expr.replace(

    /f(\d+):f(\d+)/g,

    (
      _,
      start,
      end
    ) =>
    {
      const a =
        Number(start);

      const b =
        Number(end);

      /* ------------------------------
         INVALID RANGE
      ------------------------------ */

      if (

        Number.isNaN(a) ||

        Number.isNaN(b) ||

        a > b
      )
      {
        return "undefined";
      }

      /* ------------------------------
         EXPAND RANGE
      ------------------------------ */

      const ids = [];

      for (
        let i = a;
        i <= b;
        i++
      )
      {
        ids.push(
          `f${i}`
        );
      }

      return ids.join(",");
    }
  );
}
