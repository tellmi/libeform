// implementations/web_viewer/ui/errors.js

/**
 * Viewer error UI utilities.
 *
 * Responsibilities:
 * - display blocking runtime errors
 * - report non-blocking warnings
 * - manage error overlay lifecycle
 *
 * IMPORTANT:
 * This module is viewer/UI-only.
 *
 * It does NOT belong in libeform core.
 *
 * IMPORTANT:
 * Blocking errors:
 * - interrupt user interaction
 * - require explicit dismissal
 *
 * Non-blocking warnings:
 * - remain console-only
 * - do not interrupt workflow
 */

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
   OVERLAY STATE
================================== */

/**
 * Active blocking error overlay.
 */
let errorOverlay = null;

/**
 * Active overlay message node.
 */
let errorTextNode = null;

/* ==================================
   BLOCKING ERROR OVERLAY
================================== */

/**
 * Display blocking runtime error overlay.
 *
 * IMPORTANT:
 * Overlay is singleton-based and reused.
 */
export function showErrorOverlay(
  message
)
{
  console.error(
    "[viewer:error]",
    message
  );

  debug(
    "[showErrorOverlay]",
    message
  );

  /* ----------------------------------
     CREATE OVERLAY
  ---------------------------------- */

  if (!errorOverlay)
  {
    errorOverlay =
      document.createElement(
        "div"
      );

    Object.assign(
      errorOverlay.style,
      {

        position: "fixed",

        inset: "0",

        background:
          "rgba(0,0,0,0.85)",

        color: "white",

        display: "flex",

        flexDirection:
          "column",

        alignItems: "center",

        justifyContent:
          "center",

        zIndex: "9999",

        padding: "20px",

        textAlign: "center"
      }
    );

    /* ------------------------------
       CONTENT CONTAINER
    ------------------------------ */

    const content =
      document.createElement(
        "div"
      );

    content.style.maxWidth =
      "600px";

    /* ------------------------------
       ERROR MESSAGE
    ------------------------------ */

    const text =
      document.createElement(
        "div"
      );

    text.style.marginBottom =
      "20px";

    text.style.whiteSpace =
      "pre-wrap";

    /* ------------------------------
       CLOSE BUTTON
    ------------------------------ */

    const button =
      document.createElement(
        "button"
      );

    button.textContent =
      "Close and Continue";

    button.style.padding =
      "10px 16px";

    button.style.cursor =
      "pointer";

    button.onclick =
      () =>
    {
      closeErrorOverlay();
    };

    /* ------------------------------
       ASSEMBLE OVERLAY
    ------------------------------ */

    content.appendChild(
      text
    );

    content.appendChild(
      button
    );

    errorOverlay.appendChild(
      content
    );

    errorTextNode =
      text;

    document.body.appendChild(
      errorOverlay
    );
  }

  /* ----------------------------------
     UPDATE MESSAGE
  ---------------------------------- */

  errorTextNode.textContent =
    String(message);
}

/* ==================================
   CLOSE OVERLAY
================================== */

/**
 * Remove active error overlay.
 */
export function closeErrorOverlay()
{
  if (!errorOverlay)
  {
    return;
  }

  debug(
    "[closeErrorOverlay]"
  );

  errorOverlay.remove();

  errorOverlay = null;

  errorTextNode = null;
}

/* ==================================
   NON-BLOCKING WARNING
================================== */

/**
 * Report runtime warning.
 *
 * IMPORTANT:
 * Warnings do NOT interrupt:
 * - rendering
 * - interaction
 * - navigation
 */
export function reportWarning(
  message
)
{
  console.warn(
    "[viewer:warning]",
    message
  );

  debug(
    "[reportWarning]",
    message
  );
}
