// libs/render/renderPage.js

/**
 * Page-level rendering runtime.
 *
 * Responsibilities:
 * - instantiate SVG pages
 * - register runtime fields
 * - render field values
 * - bind interactions
 * - maintain target-specific caches
 *
 * IMPORTANT:
 * renderPage() owns:
 * - page SVG instantiation
 * - runtime registration
 * - field rendering
 * - interaction binding
 *
 * IMPORTANT:
 * renderPage() does NOT:
 * - own canonical form state
 * - orchestrate full document rendering
 * - perform global rendering coordination
 *
 * IMPORTANT:
 * Rendering is target-aware.
 *
 * Examples:
 * - live
 * - export
 * - preview
 * - detached
 */

/* ==================================
   RUNTIME REGISTRATION
================================== */

import {
  registerFields
}
from "../../implementations/web_viewer/render/register.js";

/* ==================================
   INTERACTION BINDING
================================== */

import {
  attachFieldClick
}
from "../../implementations/web_viewer/editor/attachFieldClick.js";

/* ==================================
   FIELD RENDERING
================================== */

import {
  renderField,
  resolveFieldRuntime
}
from "./renderField.js";

/* ==================================
   NAVIGATION UI
================================== */

import {
  updatePageIndicator,
  updateNavButtons
}
from "../../implementations/web_viewer/navigation/navigation.js";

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
   CREATE PAGE SVG
================================== */

/**
 * Create SVG page instance from
 * layout page source.
 */
export function createPageSVG(
  pageData
)
{
  const rawSVG =

    typeof pageData === "string"

      ? pageData

      : pageData?.svg;

  if (!rawSVG)
  {
    console.warn(
      "[createPageSVG] missing svg"
    );

    return null;
  }

  /* ----------------------------------
     PARSE SVG
  ---------------------------------- */

  const doc =
    new DOMParser()
      .parseFromString(
        rawSVG,
        "image/svg+xml"
      );

  const svg =
    doc.documentElement;

  if (!svg)
  {
    console.warn(
      "[createPageSVG] invalid svg"
    );

    return null;
  }

  /* ----------------------------------
     ENSURE SVG NAMESPACE
  ---------------------------------- */

  svg.setAttribute(

    "xmlns",

    "http://www.w3.org/2000/svg"
  );

  return svg;
}

/* ==================================
   RENDER PAGE
================================== */

/**
 * Render a single page into
 * a target-specific container.
 */
export async function renderPage(
  index,
  viewerState,
  options = {}
)
{
  const {

    targetId = "live",

    targetContainer = null,

    onCommit = null

  } = options;

  /* ----------------------------------
     TARGET CONTAINER
  ---------------------------------- */

  const container =

    targetContainer ||

    document.getElementById(
      "container"
    );

  if (!container)
  {
    console.warn(
      "[renderPage] missing container"
    );

    return null;
  }

  /* ----------------------------------
     LIVE TARGET RESET

     IMPORTANT:
     Detached targets may intentionally
     accumulate cached pages.

     Only live rendering clears
     the visible container.
  ---------------------------------- */

  if (targetId === "live")
  {
    container.innerHTML = "";
  }

  /* ----------------------------------
     FORM STATE
  ---------------------------------- */

  const form =
    viewerState.form;

  if (!form)
  {
    console.warn(
      "[renderPage] missing form"
    );

    return null;
  }

  /* ----------------------------------
     PAGE DATA
  ---------------------------------- */

  const pageData =
    form.layout?.[index];

  if (!pageData)
  {
    console.warn(
      "[renderPage] missing page",
      index
    );

    return null;
  }

  /* ----------------------------------
     SVG INSTANCE
  ---------------------------------- */

  const svg =
    createPageSVG(
      pageData
    );

  if (!svg)
  {
    return null;
  }

  debug(
    "[renderPage] svg fields",
    svg.querySelectorAll(
      "[data-eform-field]"
    ).length
  );

  /* ----------------------------------
     PAGE WRAPPER
  ---------------------------------- */

  const page =
    document.createElement(
      "div"
    );

  page.className =
    "page";

  page.style.position =
    "relative";

  page.appendChild(svg);

  container.appendChild(page);

  /* ----------------------------------
     PAGE CACHE

     IMPORTANT:
     Runtime page ownership is tracked
     per rendering target.
  ---------------------------------- */

  if (!viewerState.ui.pageCache)
  {
    viewerState.ui.pageCache =
      {};
  }

  if (
    !viewerState.ui.pageCache[
      targetId
    ]
  )
  {
    viewerState.ui.pageCache[
      targetId
    ] = {};
  }

  viewerState.ui.pageCache[
    targetId
  ][index] = {

    page,

    svg
  };

  /* ----------------------------------
     RUNTIME REGISTRATION
  ---------------------------------- */

  registerFields(

    svg,

    viewerState,

    (
      el,
      state,
      fieldId
    ) =>
    {
      attachFieldClick(

        el,

        state,

        fieldId,

        onCommit
      );
    },

    {
      targetId
    }
  );

  /* ----------------------------------
     FIELD RENDERING

     IMPORTANT:
     Rendering is target-aware.

     Enables:
     - live rendering
     - preview rendering
     - detached rendering
     - export rendering
  ---------------------------------- */

  const fieldMap =
    viewerState.ui?.fieldMap?.[
      targetId
    ] || {};

  for (
    const fieldId of
    Object.keys(fieldMap)
  )
  {
    const resolved =
      resolveFieldRuntime(

        viewerState,

        fieldId,

        {
          targetId
        }
      );

    if (!resolved)
    {
      continue;
    }

    renderField(
      resolved
    );
  }

  /* ----------------------------------
     NAVIGATION UI

     IMPORTANT:
     Only live target updates
     browser navigation controls.
  ---------------------------------- */

  if (targetId === "live")
  {
    updatePageIndicator(
      viewerState
    );

    updateNavButtons(
      viewerState
    );
  }

  debug(
    "[renderPage] complete",
    index,
    targetId
  );

  return {

    targetId,

    page,

    svg
  };
}
