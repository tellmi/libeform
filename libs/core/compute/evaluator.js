// libs/core/compute/evaluator.js

/**
 * Formula AST evaluator.
 *
 * Responsibilities:
 * - evaluate parsed formula AST nodes
 * - resolve canonical field references
 * - execute builtin formula functions
 * - normalize invalid operations
 *
 * IMPORTANT:
 * Evaluation must remain deterministic.
 *
 * IMPORTANT:
 * Invalid arithmetic intentionally resolves to:
 *
 *   undefined
 *
 * instead of:
 * - throwing
 * - propagating NaN
 * - propagating Infinity
 */

/* ==================================
   CONTEXT RESOLUTION
================================== */

import {
  resolveValue
}
from "./context.js";

/* ==================================
   INTERNAL HELPERS
================================== */

/**
 * Detect undefined runtime values.
 */
function isUndefinedValue(
  value
)
{
  return value === undefined;
}

/* ==================================
   BUILTIN FUNCTIONS
================================== */

/**
 * SUM(...)
 *
 * IMPORTANT:
 * Undefined arguments invalidate
 * the entire expression.
 */
function fn_sum(
  args
)
{
  if (
    args.some(
      isUndefinedValue
    )
  )
  {
    return undefined;
  }

  return args.reduce(
    (a, b) => a + b,
    0
  );
}

/**
 * ROUND(value, digits)
 */
function fn_round(
  args
)
{
  const [

    value,

    digits = 0

  ] = args;

  if (

    isUndefinedValue(value) ||

    isUndefinedValue(digits)
  )
  {
    return undefined;
  }

  const factor =
    Math.pow(
      10,
      digits
    );

  return (
    Math.round(
      value * factor
    ) / factor
  );
}

/* ==================================
   FUNCTION REGISTRY
================================== */

/**
 * Builtin formula function registry.
 *
 * IMPORTANT:
 * Function names are lowercase.
 */
const FUNCTIONS = {

  sum:
    fn_sum,

  round:
    fn_round
};

/* ==================================
   AST EVALUATOR
================================== */

/**
 * Evaluate parsed formula AST.
 *
 * Supported node types:
 * - number
 * - field
 * - binary
 * - call
 */
export function evaluateAST(
  node,
  data
)
{
  if (!node)
  {
    return undefined;
  }

  switch (node.type)
  {
    /* --------------------------------
       NUMBER LITERAL
    -------------------------------- */

    case "number":
    {
      return node.value;
    }

    /* --------------------------------
       FIELD REFERENCE
    -------------------------------- */

    case "field":
    {
      return resolveValue(
        data,
        node.id
      );
    }

    /* --------------------------------
       BINARY OPERATION
    -------------------------------- */

    case "binary":
    {
      const left =
        evaluateAST(
          node.left,
          data
        );

      const right =
        evaluateAST(
          node.right,
          data
        );

      /* ----------------------------
         INVALID OPERANDS
      ---------------------------- */

      if (

        isUndefinedValue(left) ||

        isUndefinedValue(right)
      )
      {
        return undefined;
      }

      switch (node.op)
      {
        case "+":
        {
          return left + right;
        }

        case "-":
        {
          return left - right;
        }

        case "*":
        {
          return left * right;
        }

        case "/":
        {
          /* ------------------------
             DIVISION BY ZERO
          ------------------------ */

          if (right === 0)
          {
            return undefined;
          }

          return left / right;
        }
      }

      return undefined;
    }

    /* --------------------------------
       FUNCTION CALL
    -------------------------------- */

    case "call":
    {
      const fn =
        FUNCTIONS[
          node.name
        ];

      /* ----------------------------
         UNKNOWN FUNCTION
      ---------------------------- */

      if (!fn)
      {
        return undefined;
      }

      /* ----------------------------
         EVALUATE ARGUMENTS
      ---------------------------- */

      const args =
        node.args.map(
          (arg) =>
            evaluateAST(
              arg,
              data
            )
        );

      return fn(args);
    }
  }

  /* ----------------------------------
     UNKNOWN NODE TYPE
  ---------------------------------- */

  return undefined;
}
