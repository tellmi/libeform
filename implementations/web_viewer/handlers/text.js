// implementations/web_viewer/handlers/text.js

/**
 * Text / number interaction handler.
 *
 * Responsibilities:
 * - detect editable text fields
 * - open detached editor overlays
 * - normalize number input
 * - commit canonical state updates
 * - support keyboard navigation
 *
 * IMPORTANT:
 * Canonical runtime state remains the
 * single source of truth.
 *
 * IMPORTANT:
 * Computed values override canonical
 * input data for visible rendering.
 *
 * IMPORTANT:
 * SVG typography is canonical.
 *
 * The HTML editor derives visual styling
 * from rendered SVG text nodes.
 */

import {
  parseNumberFlexible
}
from "../utils/number.js";

import {
  openInteraction
}
from "../ui/overlay/lifecycle.js";

import {
  createOverlay,
  getOverlayRect
}
from "../ui/overlay/overlay.js";

import {
  focusNextField
}
from "../navigation/navigation.js";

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
   TEXT / NUMBER HANDLER
================================== */

/**
 * Handle text and number interaction.
 */
export async function handleText(
  ctx
)
{
  const {

    state,

    el,

    fieldId,

    commit

  } = ctx;

  /* ----------------------------------
     RESOLVE FORM
  ---------------------------------- */

  const form =
    state.form;

  if (!form)
  {
    return false;
  }

  /* ----------------------------------
     RESOLVE FIELD REGISTRY
  ---------------------------------- */

  const registry =
    state.ui
      ?.fieldMap
      ?.live
      ?.[fieldId];

  const field =
    registry?.field;

  /* ----------------------------------
     VALIDATE FIELD TYPE
  ---------------------------------- */

  if (

    field?.type !== "string" &&

    field?.type !== "number"
  )
  {
    return false;
  }

  /* ----------------------------------
     RESOLVE GEOMETRY NODE
  ---------------------------------- */

  const geometry =

    registry.geometryNode ||

    el.querySelector(
      "rect, line, circle, ellipse, path"
    );

  if (!geometry)
  {
    return false;
  }

  /* ----------------------------------
     RESOLVE SCREEN RECT
  ---------------------------------- */

  const rect =
    getOverlayRect(
      geometry
    );

  if (!rect)
  {
    return false;
  }

  /* ----------------------------------
     RESOLVE VALUE NODE

     IMPORTANT:
     SVG typography remains canonical.
  ---------------------------------- */

  const valueNode =
    el.querySelector(
      ".value, text"
    );

  const valueStyle =
    valueNode
      ? window.getComputedStyle(
          valueNode
        )
      : null;

  /* ----------------------------------
     MULTILINE CONFIGURATION
  ---------------------------------- */

  const multiline =
    field.ui?.multiline ===
    true;

  /* ----------------------------------
     OPEN DETACHED INTERACTION
  ---------------------------------- */

  openInteraction(
    el,
    (close) =>
    {
      /* ------------------------------
         HIDE SVG VALUE

         Prevents overlap between:
         - SVG render layer
         - HTML editor overlay
      ------------------------------ */

      if (valueNode)
      {
        valueNode.style.visibility =
          "hidden";
      }

      /* ------------------------------
         CREATE INPUT ELEMENT
      ------------------------------ */

      const input =

        multiline

          ? document.createElement(
              "textarea"
            )

          : document.createElement(
              "input"
            );

      input.className =
        "eform-editor";

      if (!multiline)
      {
        input.type =
          "text";
      }

      /* ------------------------------
         RESOLVE CURRENT VALUE

         Visible value priority:

           computed > data
      ------------------------------ */

      const computed =
        form.computed?.[fieldId];

      const data =
        form.data?.[fieldId];

      const currentValue =
        computed !== undefined
          ? computed
          : data;

      input.value =
        currentValue ?? "";

      /* ------------------------------
         INPUT STYLING
      ------------------------------ */

      input.style.width =
        "100%";

      input.style.height =
        "100%";

      input.style.margin =
        "0";

      input.style.padding =

        multiline
          ? "4px 6px"
          : "0 8px";

      input.style.border =
        "none";

      input.style.outline =
        "none";

      input.style.background =
        "transparent";

      input.style.boxSizing =
        "border-box";

      /* ------------------------------
         DERIVE TYPOGRAPHY
      ------------------------------ */

      input.style.fontFamily =

        valueStyle?.fontFamily ||

        "sans-serif";

      const baseFontSize =
        parseFloat(
          valueStyle?.fontSize ||
          "14"
        );

      const editorScale =

        multiline
          ? 5.2
          : 5.2;

      input.style.fontSize =
        `${baseFontSize * editorScale}px`;

      input.style.fontWeight =

        valueStyle?.fontWeight ||

        "normal";

      input.style.lineHeight =

        multiline
          ? "1.25"
          : "normal";

      /* ------------------------------
         MULTILINE STYLING
      ------------------------------ */

      if (multiline)
      {
        input.style.resize =
          "none";

        input.style.overflow =
          "auto";

        input.style.whiteSpace =
          "pre-wrap";

        input.style.wordBreak =
          "break-word";
      }

      /* ------------------------------
         CREATE OVERLAY
      ------------------------------ */

      const overlay =
        createOverlay({

          fieldId,

          element:
            input,

          rect,

          className:
            "eform-overlay",

          zIndex:
            99999
        });

      /* ------------------------------
         MAX LENGTH HELPER
      ------------------------------ */

      function updateMaxLengthHelper(
        value
      )
      {
        const helper =
          el.querySelector(
            ".maxlength-helper"
          );

        if (!helper)
        {
          return;
        }

        const maxLength =
          field?.maxLength;

        if (
          typeof maxLength !==
          "number"
        )
        {
          helper.textContent =
            "";

          return;
        }

        helper.textContent =
          `${value.length}/${maxLength}`;
      }

      /* ------------------------------
         INITIAL HELPER RENDER
      ------------------------------ */

      updateMaxLengthHelper(
        input.value
      );

      /* ------------------------------
         INITIAL FOCUS
      ------------------------------ */

      queueMicrotask(
        () =>
        {
          input.focus({
            preventScroll: true
          });

          const len =
            input.value.length;

          input.setSelectionRange(
            len,
            len
          );
        }
      );

      let done = false;

      /* ------------------------------
         APPLY VALUE
      ------------------------------ */

      async function apply()
      {
        if (done)
        {
          return;
        }

        done = true;

        let value =
          input.value;

        /* --------------------------
           NORMALIZE EMPTY STRING
        -------------------------- */

        if (

          typeof value ===
            "string" &&

          !multiline
        )
        {
          value =
            value.trim();
        }

        /* --------------------------
           NUMBER NORMALIZATION
        -------------------------- */

        if (
          field.type === "number"
        )
        {
          value =
            parseNumberFlexible(
              value
            );
        }

        debug(
          "[handleText] apply",
          fieldId,
          value
        );

        await commit(
          fieldId,
          value
        );
      }

      /* ------------------------------
         CANCEL INTERACTION
      ------------------------------ */

      function cancel()
      {
        done = true;

        cleanupOutsideClick();

        close();
      }

      /* ------------------------------
         APPLY + CLOSE
      ------------------------------ */

      async function applyAndClose()
      {
        cleanupOutsideClick();

        await apply();

        close();
      }

      /* ------------------------------
         APPLY + NAVIGATE
      ------------------------------ */

      async function applyAndNavigate(
        backwards = false
      )
      {
        cleanupOutsideClick();

        await apply();

        close({
          restoreFocus: false
        });

        requestAnimationFrame(
          () =>
          {
            focusNextField(
              state,
              fieldId,
              backwards
            );
          }
        );
      }

      /* ------------------------------
         LIVE INPUT UPDATE
      ------------------------------ */

      input.addEventListener(
        "input",
        () =>
        {
          updateMaxLengthHelper(
            input.value
          );
        }
      );

      /* ------------------------------
         OUTSIDE CLICK COMMIT
      ------------------------------ */

      async function handleOutsideClick(
        event
      )
      {
        if (
          input.contains(
            event.target
          )
        )
        {
          return;
        }

        if (
          overlay.element.contains(
            event.target
          )
        )
        {
          return;
        }

        await applyAndClose();
      }

      function cleanupOutsideClick()
      {
        document.removeEventListener(
          "pointerdown",
          handleOutsideClick,
          true
        );
      }

      queueMicrotask(
        () =>
        {
          document.addEventListener(
            "pointerdown",
            handleOutsideClick,
            true
          );
        }
      );

      /* ------------------------------
         KEYBOARD EVENTS
      ------------------------------ */

      input.addEventListener(
        "keydown",
        async (e) =>
        {
          /* --------------------------
             ENTER

             Multiline fields keep
             Enter for line breaks.
          -------------------------- */

          if (

            e.key === "Enter" &&

            !multiline
          )
          {
            e.preventDefault();

            await applyAndNavigate(
              false
            );

            return;
          }

          /* --------------------------
             TAB NAVIGATION
          -------------------------- */

          if (e.key === "Tab")
          {
            e.preventDefault();

            await applyAndNavigate(
              e.shiftKey
            );

            return;
          }

          /* --------------------------
             ESCAPE
          -------------------------- */

          if (e.key === "Escape")
          {
            e.preventDefault();

            cancel();
          }
        }
      );

      /* ------------------------------
         CLEANUP
      ------------------------------ */

      return () =>
      {
        cleanupOutsideClick();

        /* --------------------------
           RESTORE SVG VALUE
        -------------------------- */

        if (valueNode)
        {
          valueNode.style.visibility =
            "";
        }

        overlay.remove();
      };
    }
  );

  return true;
}
