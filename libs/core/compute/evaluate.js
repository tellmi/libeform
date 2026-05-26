// libs/core/compute/evaluate.js

/**
 * Formula evaluation pipeline.
 *
 * Responsibilities:
 * - expand ranges
 * - parse expression AST
 * - evaluate AST
 * - normalize invalid results
 *
 * IMPORTANT:
 * Evaluation must NEVER throw.
 *
 * Invalid formulas intentionally resolve to:
 *
 *   undefined
 *
 * instead of crashing runtime systems.
 */

/* ==================================
   PARSER
================================== */

import {
  parse
}
from "./parser.js";

/* ==================================
   AST EVALUATION
================================== */

import {
  evaluateAST
}
from "./evaluator.js";

/* ==================================
   RANGE EXPANSION
================================== */

import {
  expandRanges
}
from "./range.js";

/* ==================================
   DEBUG CONFIGURATION
================================== */

/**
 * Conditional debug logger.
 */
function debug(...args)
{
  if (window.EFORM_DEBUG)
  {
    console.log(...args);
  }
}

/* ==================================
   EXPRESSION EVALUATION
================================== */

/**
 * Evaluate formula expression safely.
 *
 * Returns:
 * - computed result
 * - undefined on failure
 */
export function evaluateExpression(
  expr,
  data = {}
)
{
  /* ----------------------------------
     VALIDATE EXPRESSION
  ---------------------------------- */

  if (

    !expr ||

    typeof expr !== "string"
  )
  {
    return undefined;
  }

  try
  {
    /* --------------------------------
       RANGE EXPANSION

       Example:
         SUM(f1:f5)
    -------------------------------- */

    const expanded =
      expandRanges(expr);

    debug(
      "[evaluate] expanded",
      expr,
      "→",
      expanded
    );

    /* --------------------------------
       INVALID RANGE EXPANSION
    -------------------------------- */

    if (
      expanded.includes(
        "undefined"
      )
    )
    {
      return undefined;
    }

    /* --------------------------------
       PARSE AST
    -------------------------------- */

    const ast =
      parse(expanded);

    debug(
      "[evaluate] ast",
      ast
    );

    /* --------------------------------
       EVALUATE AST
    -------------------------------- */

    const result =
      evaluateAST(
        ast,
        data
      );

    debug(
      "[evaluate] result",
      result
    );

    /* --------------------------------
       NORMALIZE INVALID RESULTS
    -------------------------------- */

    if (
      result === undefined
    )
    {
      return undefined;
    }

    if (

      result === Infinity ||

      result === -Infinity
    )
    {
      return undefined;
    }

    if (
      Number.isNaN(result)
    )
    {
      return undefined;
    }

    return result;
  }

  catch (err)
  {
    console.warn(
      "[evaluate] failed",
      expr,
      err
    );

    return undefined;
  }
}
