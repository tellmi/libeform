// libs/render/renderDocument.js

/**
 * Document-level rendering orchestration.
 *
 * Responsibilities:
 * - orchestrate page rendering
 * - support detached render targets
 * - support export rendering
 * - support incremental rendering
 *
 * IMPORTANT:
 * This renderer is evolving toward:
 * - full detached rendering
 * - export rendering
 * - preview cache assembly
 * - incremental page rendering
 *
 * Current behaviour:
 * - renders current viewer page
 * - already exposes document-level API
 *
 * IMPORTANT:
 * Rendering targets are isolated.
 *
 * Examples:
 * - live
 * - export
 * - preview
 * - detached runtime
 */

/* ==================================
   PAGE RENDERER
================================== */

import {
  renderPage
}
from "./renderPage.js";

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
   RENDER DOCUMENT
================================== */

/**
 * Render document pages into
 * target-specific render output.
 */
export async function renderDocument(
  viewerState,
  options = {}
)
{
  const {

    targetId = "live",

    allPages = false

  } = options;

  /* ----------------------------------
     FORM STATE
  ---------------------------------- */

  const form =
    viewerState.form;

  if (!form)
  {
    console.warn(
      "[renderDocument] missing form"
    );

    return null;
  }

  /* ----------------------------------
     PAGE SELECTION
  ---------------------------------- */

  let pageIndices;

  if (allPages)
  {
    pageIndices =
      form.layout.map(
        (_, index) => index
      );
  }

  else
  {
    pageIndices = [

      viewerState.ui
        ?.currentPageIndex || 0
    ];
  }

  debug(
    "[renderDocument] pages",
    pageIndices
  );

  /* ----------------------------------
     PAGE CACHE RESET

     IMPORTANT:
     Live rendering keeps only
     the current visible page.

     Detached targets may intentionally
     accumulate multi-page caches.
  ---------------------------------- */

  if (

    targetId === "live" &&

    viewerState.ui?.pageCache
  )
  {
    viewerState.ui.pageCache[
      targetId
    ] = {};

    debug(
      "[renderDocument] live cache reset"
    );
  }

  /* ----------------------------------
     RENDER RESULTS
  ---------------------------------- */

  const renderedPages =
    [];

  /* ----------------------------------
     PAGE RENDER LOOP
  ---------------------------------- */

  for (const index of pageIndices)
  {
    const result =
      await renderPage(

        index,

        viewerState,

        {

          ...options,

          targetId
        }
      );

    if (result)
    {
      renderedPages.push(
        result
      );
    }
  }

  debug(
    "[renderDocument] rendered pages",
    renderedPages.length
  );

  console.log(
    "[renderDocument] complete",
    renderedPages.length,
    targetId
  );

  /* ----------------------------------
     DOCUMENT RESULT
  ---------------------------------- */

  return {

    targetId,

    pages:
      renderedPages
  };
}
