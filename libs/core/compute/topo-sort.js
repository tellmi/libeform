// libs/core/compute/topo-sort.js

/**
 * Deterministic topological sorting.
 *
 * Responsibilities:
 * - resolve formula evaluation order
 * - stabilize dependency traversal
 * - guarantee repeatable ordering
 * - detect circular dependencies
 *
 * IMPORTANT:
 * Evaluation order MUST remain stable
 * across runtime executions.
 *
 * Deterministic ordering prevents:
 * - unstable recomputation
 * - inconsistent chained formulas
 * - nondeterministic render updates
 */

/* ==================================
   TOPOLOGICAL SORT
================================== */

/**
 * Resolve deterministic dependency order.
 *
 * Returns:
 *
 * {
 *   order: [],
 *   hasCycle: Boolean,
 *   cycleNodes: []
 * }
 */
export function topoSort(
  graph
)
{
  const nodes =
    graph.nodes;

  const inDegree = {};

  const adjacency = {};

  /* ----------------------------------
     INITIALIZE GRAPH STRUCTURES
  ---------------------------------- */

  for (const id of Object.keys(
    nodes
  ))
  {
    inDegree[id] = 0;

    adjacency[id] = [];
  }

  /* ----------------------------------
     BUILD EDGES

     Edge direction:
       dependency → dependent
  ---------------------------------- */

  for (const id of Object.keys(
    nodes
  ))
  {
    for (const dep of nodes[id].deps)
    {
      /* ------------------------------
         SKIP EXTERNAL DEPENDENCIES

         IMPORTANT:
         Only formula nodes participate
         in graph ordering.
      ------------------------------ */

      if (!nodes[dep])
      {
        continue;
      }

      adjacency[dep].push(id);

      inDegree[id]++;
    }
  }

  /* ----------------------------------
     INITIAL QUEUE

     IMPORTANT:
     Queue is sorted deterministically.
  ---------------------------------- */

  const queue =

    Object.keys(nodes)

      .sort()

      .filter(
        (id) =>
          inDegree[id] === 0
      );

  const order = [];

  /* ----------------------------------
     SORT LOOP
  ---------------------------------- */

  while (queue.length)
  {
    const current =
      queue.shift();

    order.push(current);

    /* ------------------------------
       RESOLVE DEPENDENTS
    ------------------------------ */

    for (const next of adjacency[current])
    {
      inDegree[next]--;

      if (inDegree[next] === 0)
      {
        queue.push(next);

        /* --------------------------
           DETERMINISTIC ORDERING
        -------------------------- */

        queue.sort();
      }
    }
  }

  /* ----------------------------------
     CYCLE DETECTION

     IMPORTANT:
     Any node with remaining
     inDegree participates in
     a dependency cycle.
  ---------------------------------- */

  const cycleNodes =

    Object.keys(inDegree)

      .filter(
        (id) =>
          inDegree[id] > 0
      )

      .sort();

  const hasCycle =
    cycleNodes.length > 0;

  return {

    order,

    hasCycle,

    cycleNodes
  };
}
