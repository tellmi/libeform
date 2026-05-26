// libs/core/model/dependencies.js

/**
 * Canonical dependency utilities.
 *
 * Responsibilities:
 * - build dependency graphs
 * - build reverse dependency graphs
 * - detect dependency cycles
 * - produce deterministic evaluation order
 *
 * IMPORTANT:
 * This module is compute-model infrastructure only.
 *
 * IMPORTANT:
 * This module must remain:
 * - UI-agnostic
 * - pipeline-agnostic
 * - side-effect free
 *
 * IMPORTANT:
 * Dependency ordering MUST remain deterministic
 * across runtime executions.
 */

/* ==================================
   DEPENDENCY GRAPH
================================== */

/**
 * Build dependency graph from formulas.
 *
 * Example:
 *
 * {
 *   f3: ["f1", "f2"]
 * }
 */
export function buildDependencyGraph(
  formulas = {}
)
{
  const graph = {};

  for (const key in formulas)
  {
    graph[key] =
      extractDependencies(
        formulas[key]
      );
  }

  return graph;
}

/* ==================================
   REVERSE GRAPH
================================== */

/**
 * Build reverse dependency graph.
 *
 * Example:
 *
 * {
 *   f1: ["f3"]
 * }
 */
export function buildReverseGraph(
  graph
)
{
  const reverse = {};

  for (const node in graph)
  {
    graph[node].forEach(
      (dep) =>
    {
      if (!reverse[dep])
      {
        reverse[dep] = [];
      }

      reverse[dep].push(node);
    });
  }

  return reverse;
}

/* ==================================
   CYCLE DETECTION
================================== */

/**
 * Detect cyclic dependency fields.
 *
 * Returns:
 *   Set<string>
 */
export function detectCycles(
  graph
)
{
  const visited =
    new Set();

  const stack =
    new Set();

  const cycles =
    new Set();

  /* ----------------------------------
     DEPTH-FIRST SEARCH
  ---------------------------------- */

  function dfs(node)
  {
    /* ------------------------------
       CYCLE DETECTED
    ------------------------------ */

    if (stack.has(node))
    {
      cycles.add(node);

      return;
    }

    /* ------------------------------
       ALREADY VISITED
    ------------------------------ */

    if (visited.has(node))
    {
      return;
    }

    visited.add(node);

    stack.add(node);

    /* ------------------------------
       VISIT DEPENDENCIES
    ------------------------------ */

    (graph[node] || [])
      .forEach((dep) =>
    {
      dfs(dep);

      /* ----------------------------
         PROPAGATE CYCLE MARKING
      ---------------------------- */

      if (cycles.has(dep))
      {
        cycles.add(node);
      }
    });

    stack.delete(node);
  }

  /* ----------------------------------
     VISIT GRAPH
  ---------------------------------- */

  for (const node in graph)
  {
    dfs(node);
  }

  return cycles;
}

/* ==================================
   EVALUATION ORDER
================================== */

/**
 * Build deterministic evaluation order.
 *
 * IMPORTANT:
 * Cyclic fields are excluded.
 */
export function buildEvaluationOrder(
  graph,
  cyclicFields
)
{
  const inDegree = {};

  const order = [];

  /* ----------------------------------
     INITIALIZE IN-DEGREE
  ---------------------------------- */

  for (const node in graph)
  {
    inDegree[node] = 0;
  }

  /* ----------------------------------
     BUILD IN-DEGREE
  ---------------------------------- */

  for (const node in graph)
  {
    graph[node].forEach(
      (dep) =>
    {
      /* ----------------------------
         INTERNAL GRAPH ONLY
      ---------------------------- */

      if (
        graph[dep] !== undefined
      )
      {
        inDegree[node]++;
      }
    });
  }

  /* ----------------------------------
     INITIAL QUEUE
  ---------------------------------- */

  const queue = [];

  for (const node in inDegree)
  {
    if (

      inDegree[node] === 0 &&

      !cyclicFields.has(node)
    )
    {
      queue.push(node);
    }
  }

  /* ----------------------------------
     DETERMINISTIC ORDER
  ---------------------------------- */

  queue.sort();

  /* ----------------------------------
     TOPOLOGICAL SORT
  ---------------------------------- */

  while (queue.length)
  {
    const node =
      queue.shift();

    order.push(node);

    /* ------------------------------
       RESOLVE DEPENDENTS
    ------------------------------ */

    for (const next in graph)
    {
      if (
        graph[next].includes(node)
      )
      {
        inDegree[next]--;

        if (

          inDegree[next] === 0 &&

          !cyclicFields.has(next)
        )
        {
          queue.push(next);

          /* ------------------------
             DETERMINISTIC ORDER
          ------------------------ */

          queue.sort();
        }
      }
    }
  }

  return order;
}

/* ==================================
   DEPENDENCY EXTRACTION
================================== */

/**
 * Extract field references from formula.
 *
 * IMPORTANT:
 * This extraction is intentionally generic
 * and supports broader identifier syntax
 * than the compute parser.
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
     IDENTIFIER MATCHING

     Supported examples:
     - f1
     - total
     - group.sum
  ---------------------------------- */

  const matches =

    expr.match(
      /\b[A-Za-z][A-Za-z0-9_.-]*\b/g
    ) ||

    [];

  return matches;
}
