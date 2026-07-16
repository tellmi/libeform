 // implementations/web_viewer/handlers/dropdown.js

/**
 * Dropdown interaction handler.
 *
 * Responsibilities:
 * - detect selection fields
 * - open detached dropdown editor
 * - resolve schema-defined options
 * - commit canonical state updates
 * - integrate keyboard navigation
 *
 * IMPORTANT:
 * Viewer runtime must NEVER invent
 * schema semantics.
 *
 * Dropdown options originate ONLY from:
 *
 *   canonical schema definitions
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
   DROPDOWN HANDLER
================================== */

/**
 * Handle dropdown interaction.
 */
export async function handleDropdown(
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
     VALIDATE FIELD
  ---------------------------------- */

  if (!field)
  {
    return false;
  }

  if (
    field.type !==
    "selection"
  )
  {
    return false;
  }

  /* ----------------------------------
     RESOLVE GEOMETRY NODE

     Used for:
     - overlay placement
     - detached interaction geometry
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
         CREATE SELECT ELEMENT
      ------------------------------ */

      const select =
        document.createElement(
          "select"
        );

      select.className =
        "eform-dropdown-editor";

      /* ------------------------------
         SELECT STYLING
      ------------------------------ */

      select.style.width =
        "100%";

      select.style.height =
        "100%";

      select.style.margin =
        "0";

      select.style.padding =
        "0 6px";

      select.style.border =
        "none";

      select.style.outline =
        "none";

      select.style.background =
        "white";

      select.style.boxSizing =
        "border-box";

      select.style.fontFamily =
        "sans-serif";

      select.style.fontSize =
        `${Math.max(
          rect.height * 0.45,
          14
        )}px`;

      /* ------------------------------
         RESOLVE OPTIONS

         IMPORTANT:
         Options originate ONLY from
         canonical schema definitions.
      ------------------------------ */

      const options =
        Array.isArray(
          field.options
        )
          ? field.options
          : [];

      debug(
        "[dropdown options]",
        {
          fieldId,
          field,
          options
        }
      );

      options.forEach(
        (option) =>
        {
          const opt =
            document.createElement(
              "option"
            );

          /* --------------------------
             OBJECT OPTION
          -------------------------- */

          if (
            typeof option ===
            "object"
          )
          {
            opt.value =
              option.value;

            opt.textContent =
              option.label ??
              option.value;
          }

          /* --------------------------
             STRING OPTION
          -------------------------- */

          else
          {
            opt.value =
              option;

            opt.textContent =
              option;
          }

          select.appendChild(
            opt
          );
        }
      );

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

      if (
        currentValue !==
        undefined &&
        currentValue !== null
      )
      {
        select.value =
          String(currentValue);
      }

      /* ------------------------------
         CREATE OVERLAY
      ------------------------------ */

      const overlay =
        createOverlay({

          fieldId,

          element:
            select,

          rect,

          className:
            "eform-overlay",

          zIndex:
            99999
        });

      /* ------------------------------
         FOCUS SELECT
      ------------------------------ */

      queueMicrotask(
        () =>
        {
          select.focus({
            preventScroll: true
          });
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
          select.value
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
         CHANGE HANDLING

         IMPORTANT:
         Mouse selection:
         - commits
         - closes
         - does NOT auto-navigate

         Prevents:
         - synthetic interactions
         - dropdown chaining
         - unintended commits
      ------------------------------ */

      select.addEventListener(
        "change",
        async () =>
        {
          await applyAndClose();
        }
      );

      /* ------------------------------
         KEYBOARD HANDLING
      ------------------------------ */

      select.addEventListener(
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

     select.addEventListener(
        "blur",
        async () =>
        {
          await applyAndClose();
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
