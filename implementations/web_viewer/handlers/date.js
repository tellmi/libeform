// implementations/web_viewer/handlers/date.js

/**
 * Date interaction handler.
 *
 * Responsibilities:
 * - detect date fields
 * - open detached date editor overlay
 * - commit canonical state updates
 * - integrate keyboard navigation
 *
 * IMPORTANT:
 * This handler operates through detached
 * overlay interaction.
 *
 * IMPORTANT:
 * Canonical runtime state remains the
 * single source of truth.
 *
 * IMPORTANT:
 * Computed values override canonical
 * input data for visible rendering.
 */

import {
  openInteraction
} from "../ui/overlay/lifecycle.js";

import {
  createOverlay,
  getOverlayRect
} from "../ui/overlay/overlay.js";

import {
  focusNextField
} from "../navigation/navigation.js";

/* ==================================
   DATE HANDLER
================================== */

/**
 * Handle date field interaction.
 */
export async function handleDate(
  ctx
)
{
  const {

    state,

    el,

    fieldId,

    event,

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
    !field ||
    field.type !== "date"
  )
  {
    return false;
  }

  /* ----------------------------------
     VALID ACTIVATION EVENTS
  ---------------------------------- */

  if (
    event.type !== "pointerdown" &&
    event.type !== "click" &&
    event.type !== "keydown"
  )
  {
    return false;
  }

  /* ----------------------------------
     KEYBOARD FILTER
  ---------------------------------- */

  if (
    event.type === "keydown"
  )
  {
    const blocked = [

      "Tab",

      "Shift",

      "Control",

      "Alt",

      "Meta",

      "Escape"
    ];

    if (
      blocked.includes(event.key)
    )
    {
      return false;
    }
  }

  event.preventDefault();

  event.stopPropagation();

  /* ----------------------------------
     RESOLVE GEOMETRY NODE

     Used for:
     - overlay positioning
     - detached interaction placement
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
     OPEN DETACHED INTERACTION
  ---------------------------------- */

  openInteraction(
    el,
    (close) =>
    {
      /* ------------------------------
         CREATE INPUT
      ------------------------------ */

      const input =
        document.createElement(
          "input"
        );

      input.type =
        "date";

      input.className =
        "eform-date-editor";

      /* ------------------------------
         RESOLVE CURRENT VALUE

         IMPORTANT:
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
        typeof currentValue ===
        "string"
          ? currentValue
          : "";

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
        "0 6px";

      input.style.border =
        "none";

      input.style.outline =
        "none";

      input.style.background =
        "white";

      input.style.boxSizing =
        "border-box";

      input.style.fontFamily =
        "sans-serif";

      input.style.fontSize =
        `${Math.max(
          rect.height * 0.45,
          14
        )}px`;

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
         FOCUS INPUT
      ------------------------------ */

      queueMicrotask(
        () =>
        {
          input.focus({
            preventScroll: true
          });

          try
          {
            input.showPicker?.();
          }

          catch
          {
            /* ignore unsupported picker */
          }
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

        await commit(
          fieldId,
          input.value
        );
      }

      /* ------------------------------
         CANCEL INTERACTION
      ------------------------------ */

      function cancel()
      {
        done = true;

        close();
      }

      /* ------------------------------
         APPLY + CLOSE
      ------------------------------ */

      async function applyAndClose()
      {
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
         CHANGE EVENT
      ------------------------------ */

      input.addEventListener(
        "change",
        async () =>
        {
          await applyAndClose();
        }
      );

      /* ------------------------------
         KEYBOARD HANDLING
      ------------------------------ */

      input.addEventListener(
        "keydown",
        async (e) =>
        {
          /* --------------------------
             ENTER
          -------------------------- */

          if (e.key === "Enter")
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
         BLUR HANDLING
      ------------------------------ */

      input.addEventListener(
        "blur",
        async () =>
        {
          requestAnimationFrame(
            async () =>
            {
              if (!done)
              {
                await applyAndClose();
              }
            }
          );
        }
      );

      /* ------------------------------
         CLEANUP
      ------------------------------ */

      return () =>
      {
        overlay.remove();
      };
    }
  );

  return true;
}
