// implementations/web_viewer/navigation/navigation.js

/**
 * Viewer navigation utilities.
 *
 * Responsibilities:
 * - update page navigation UI
 * - resolve navigable field order
 * - support keyboard navigation
 * - preserve stable focus behavior
 *
 * IMPORTANT:
 * Navigation order is derived from:
 *
 *   rendered DOM order
 *
 * This guarantees navigation consistency
 * with the visible document layout.
 *
 * IMPORTANT:
 * Computed and hidden fields are excluded
 * from interactive navigation.
 */

/* ==================================
   PAGE INDICATOR
================================== */

/**
 * Update page indicator UI.
 */
export function updatePageIndicator(
  viewerState
)
{
  const el =
    document.getElementById(
      "pageIndicator"
    );

  if (!el)
  {
    return;
  }

  const total =
    viewerState.form?.layout
      ?.length || 0;

  const currentPageIndex =
    viewerState.ui
      ?.currentPageIndex || 0;

  el.textContent =
    `Page ${currentPageIndex + 1} / ${total}`;
}

/* ==================================
   NAVIGATION BUTTONS
================================== */

/**
 * Update previous/next page buttons.
 */
export function updateNavButtons(
  viewerState
)
{
  const prev =
    document.getElementById(
      "prevPageBtn"
    );

  const next =
    document.getElementById(
      "nextPageBtn"
    );

  if (!prev || !next)
  {
    return;
  }

  const total =
    viewerState.form?.layout
      ?.length || 0;

  const currentPageIndex =
    viewerState.ui
      ?.currentPageIndex || 0;

  prev.disabled =
    currentPageIndex === 0;

  next.disabled =
    currentPageIndex ===
    total - 1;
}

/* ==================================
   NAVIGABLE FIELD RESOLUTION
================================== */

/**
 * Resolve navigable fields in visual DOM order.
 *
 * IMPORTANT:
 * Navigation order follows rendered DOM order,
 * not schema declaration order.
 */
export function getNavigableFields(
  viewerState
)
{
  const seen =
    new Set();

  const list = [];

  const container =
    document.getElementById(
      "container"
    );

  if (!container)
  {
    return list;
  }

  /* ----------------------------------
     LIVE TARGET RUNTIME
  ---------------------------------- */

  const liveMap =
    viewerState.ui
      ?.fieldMap
      ?.live;

  if (!liveMap)
  {
    return list;
  }

  /* ----------------------------------
     VISUAL DOM ORDER
  ---------------------------------- */

  container
    .querySelectorAll(
      "[data-eform-field]"
    )
    .forEach((el) =>
    {
      const id =
        el.getAttribute(
          "data-eform-field"
        );

      if (!id)
      {
        return;
      }

      /* ------------------------------
         DEDUPLICATE FIELD IDS
      ------------------------------ */

      if (seen.has(id))
      {
        return;
      }

      /* ------------------------------
         RESOLVE RUNTIME REGISTRY
      ------------------------------ */

      const registry =
        liveMap[id];

      const field =
        registry?.field;

      if (!field)
      {
        return;
      }

      /* ------------------------------
         SKIP COMPUTED FIELDS

         Computed fields are read-only.
      ------------------------------ */

      if (field.computed)
      {
        return;
      }

      /* ------------------------------
         SKIP HIDDEN FIELDS
      ------------------------------ */

      if (field.hidden)
      {
        return;
      }

      seen.add(id);

      list.push({

        id,

        el,

        registry,

        field
      });
    });

  return list;
}

/* ==================================
   FOCUS NAVIGATION
================================== */

/**
 * Focus next navigable field.
 *
 * Supports:
 * - forward navigation
 * - backward navigation
 * - cyclic wrapping
 */
export async function focusNextField(
  viewerState,
  currentId,
  backwards = false
)
{
  const nav =
    getNavigableFields(
      viewerState
    );

  if (!nav.length)
  {
    return;
  }

  /* ----------------------------------
     RESOLVE CURRENT INDEX
  ---------------------------------- */

  let index =
    nav.findIndex(
      (field) =>
        field.id === currentId
    );

  if (index === -1)
  {
    index = 0;
  }

  /* ----------------------------------
     NEXT INDEX
  ---------------------------------- */

  let nextIndex =

    backwards
      ? index - 1
      : index + 1;

  /* ----------------------------------
     CYCLIC WRAP
  ---------------------------------- */

  if (nextIndex < 0)
  {
    nextIndex =
      nav.length - 1;
  }

  if (
    nextIndex >= nav.length
  )
  {
    nextIndex = 0;
  }

  const next =
    nav[nextIndex];

  if (!next?.el)
  {
    return;
  }

  /* ----------------------------------
     FOCUS ONLY

     IMPORTANT:
     Navigation intentionally does NOT:
     - open editors
     - trigger overlays
     - simulate pointer events

     Explicit user interaction owns:
     - overlay lifecycle
     - editor activation
     - commit flow
  ---------------------------------- */

  next.el.focus({

    preventScroll: true
  });

  /* ----------------------------------
     ENSURE VISIBILITY
  ---------------------------------- */

  next.el.scrollIntoView({

    block:
      "nearest",

    inline:
      "nearest",

    behavior:
      "instant"
  });
}
