// libs/core/compute/graph.js

/**
 * Formula dependency graph builder.
 *
 * Responsibilities:
 * - create canonical formula graph nodes
 * - extract field dependencies
 * - stabilize compute structure
 *
 * IMPORTANT:
 * Graph structure:
 *
 * {
 *   nodes: {
 *     fieldId: {
 *       id,
 *       expr,
 *       deps
 *     }
 *   }
 * }
 *
 * IMPORTANT:
 * Dependency extraction currently supports:
 *
 *   f1
 *   f2
 *   f10
 *   ...
 *
 * through canonical field identifiers.
 */

/* ==================================
   BUILD GRAPH
================================== */

/**
 * Build canonical dependency graph.
 */
export function buildGraph(
  formulas = {}
)
{
  const nodes = {};

  /* ----------------------------------
     BUILD GRAPH NODES
  ---------------------------------- */

  for (const [

    target,

    expr

  ] of Object.entries(
    formulas
  ))
  {
    nodes[target] = {

      id:
        target,

      expr,

      deps:
        extractDependencies(
          expr
        )
    };
  }

  return { nodes };
}

/* ==================================
   DEPENDENCY EXTRACTION
================================== */

/**
 * Extract field dependencies from formula.
 *
 * Example:
 *
 *   "f1 + f2 * f10"
 *
 * becomes:
 *
 *   ["f1", "f2", "f10"]
 */
function extractDependencies(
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
    return [];
  }

  /* ----------------------------------
     FIELD IDENTIFIER MATCHING

     IMPORTANT:
     Canonical field IDs:
 *
 *     f1
 *     f2
 *     f100
  ---------------------------------- */

  const matches =
    expr.match(
      /\bf[1-9][0-9]*\b/g
    );

  if (!matches)
  {
    return [];
  }

  /* ----------------------------------
     DEDUPLICATE DEPENDENCIES
  ---------------------------------- */

  return Array.from(
    new Set(matches)
  );
}
