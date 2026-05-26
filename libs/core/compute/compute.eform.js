// libs/core/compute/compute.eform.js

/**
 * Canonical compute pipeline.
 *
 * Responsibilities:
 * - build formula dependency graph
 * - resolve evaluation order
 * - evaluate derived formulas
 * - attach compute metadata
 *
 * IMPORTANT:
 * Compute operates ONLY on canonical state.
 *
 * IMPORTANT:
 * Compute intentionally mutates canonical state.
 *
 * IMPORTANT:
 * Runtime systems preserve references to:
 * - state.data
 * - state.computed
 *
 * Therefore object identity MUST remain stable.
 *
 * NEVER replace:
 * - state.data
 * - state.computed
 *
 * Mutate them in place instead.
 *
 * IMPORTANT:
 * Canonical separation:
 *
 *   state.data
 *     = user-entered values
 *
 *   state.computed
 *     = derived formula values
 *
 * Computed values MUST NEVER be merged back
 * into canonical input data.
 */

/* ==================================
   GRAPH BUILDING
================================== */

import {
  buildGraph
}
from "./graph.js";

import {
  topoSort
}
from "./topo-sort.js";

/* ==================================
   EXPRESSION EVALUATION
================================== */

import {
  evaluateExpression
}
from "./evaluate.js";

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

/**
 * Conditional debug group start.
 */
function debugGroup(...args)
{
  if (window.EFORM_DEBUG)
  {
    console.group(...args);
  }
}

/**
 * Conditional debug group end.
 */
function debugGroupEnd()
{
  if (window.EFORM_DEBUG)
  {
    console.groupEnd();
  }
}

/* ==================================
   COMPUTE STEP
================================== */

/**
 * Compute derived runtime values.
 */
export function computeStep(
  state,
  ctx = {}
)
{
  debugGroup(
    "[computeStep]"
  );

  /* ----------------------------------
     ENSURE CANONICAL STRUCTURES
  ---------------------------------- */

  if (!state.data)
  {
    state.data = {};
  }

  if (!state.computed)
  {
    state.computed = {};
  }

  const data =
    state.data;

  const formulas =
    state.formulas || {};

  /* ----------------------------------
     WORKING STRUCTURES
  ---------------------------------- */

  const computed = {};

  const errors = [];

  /* ----------------------------------
     BUILD DEPENDENCY GRAPH
  ---------------------------------- */

  const graph =
    buildGraph(formulas);

  debug(
    "[computeStep] graph",
    graph
  );

  /* ----------------------------------
     FILTER INVALID FORMULAS
  ---------------------------------- */

  for (const id of Object.keys(
    graph.nodes
  ))
  {
    const node =
      graph.nodes[id];

    if (

      !node.expr ||

      typeof node.expr !==
        "string"
    )
    {
      delete graph.nodes[id];

      errors.push({

        type:
          "invalid_formula",

        field: id
      });

      console.warn(
        "[computeStep] invalid formula",
        id
      );
    }
  }

  /* ----------------------------------
     TOPOLOGICAL SORT

     IMPORTANT:
     Ensures formula dependency order.
  ---------------------------------- */

  const {

    order,

    hasCycle,

    cycleNodes

  } = topoSort(graph);

  debug(
    "[computeStep] order",
    {
      order,
      hasCycle,
      cycleNodes
    }
  );

  /* ----------------------------------
     EVALUATE FORMULAS
  ---------------------------------- */

  for (const id of order)
  {
    const node =
      graph.nodes[id];

    if (!node)
    {
      continue;
    }

    /* ------------------------------
       EVALUATION CONTEXT

       IMPORTANT:
       Formula evaluation sees:
       - canonical user data
       - previously computed values

       Enables chained formulas WITHOUT:
       - mutating state.data
       - flattening computed values
    ------------------------------ */

    const evaluationContext = {

      ...data,

      ...computed
    };

    let value;

    try
    {
      value =
        evaluateExpression(
          node.expr,
          evaluationContext
        );
    }

    catch (err)
    {
      console.warn(
        "[computeStep] evaluation failed",
        id,
        err
      );

      errors.push({

        type:
          "evaluation_error",

        field: id,

        error:
          err?.message || String(err)
      });

      continue;
    }

    /* ------------------------------
       STORE COMPUTED VALUE
    ------------------------------ */

    computed[id] =
      value;

    debug(
      "[computeStep] computed",
      id,
      value
    );

    /* ------------------------------
       UNDEFINED RESULT WARNING
    ------------------------------ */

    if (
      value === undefined
    )
    {
      errors.push({

        type:
          "undefined_result",

        field: id
      });

      console.warn(
        "[computeStep] undefined result",
        id
      );
    }
  }

  /* ----------------------------------
     MUTATE state.computed IN PLACE

     IMPORTANT:
     Preserve object identity for:
     - viewer runtime
     - reactive render systems
     - detached references
  ---------------------------------- */

  for (const key of Object.keys(
    state.computed
  ))
  {
    delete state.computed[key];
  }

  Object.assign(
    state.computed,
    computed
  );

  /* ----------------------------------
     ATTACH COMPUTE METADATA
  ---------------------------------- */

  state.computeErrors =
    errors;

  state.graph =
    graph;

  debug(
    "[computeStep] finished",
    {

      computed:
        state.computed,

      errors
    }
  );

  debugGroupEnd();

  return state;
}
