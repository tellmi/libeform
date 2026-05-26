// implementations/web_viewer/editor/attachFieldClick.js

/**
 * Field interaction binding for the web viewer.
 *
 * Responsibilities:
 * - attach pointer interaction
 * - attach keyboard interaction
 * - dispatch field handlers
 * - integrate navigation system
 * - forward commits into canonical runtime
 *
 * IMPORTANT:
 * This module only binds interaction logic.
 *
 * Actual state mutation happens through:
 *
 *   commit()
 *
 * from the canonical core runtime.
 *
 * IMPORTANT:
 * Binding protection:
 *
 *   el.dataset.bound
 *
 * prevents duplicate event attachment during
 * repeated viewer rerenders.
 */

import {
  focusNextField
} from "../navigation/navigation.js";

import {
  handleBoolean
} from "../handlers/boolean.js";

import {
  handleRadio
} from "../handlers/radio.js";

import {
  handleSlider
} from "../handlers/slider.js";

import {
  handleDropdown
} from "../handlers/dropdown.js";

import {
  handleDate
} from "../handlers/date.js";

import {
  handleText
} from "../handlers/text.js";

import {
  commit
} from "../../../libs/core/commit/commit.js";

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
   FIELD INTERACTION BINDING
================================== */

/**
 * Attach interaction handlers to field element.
 *
 * Responsibilities:
 * - pointer interaction
 * - keyboard interaction
 * - accessibility navigation
 * - handler dispatching
 */
export function attachFieldClick(
  el,
  viewerState,
  fieldId,
  onCommit
)
{
  debug(
    "[bind]",
    fieldId
  );

  /* ----------------------------------
     PREVENT DUPLICATE BINDING
  ---------------------------------- */

  if (
    el.dataset.bound === "true"
  )
  {
    return;
  }

  el.dataset.bound =
    "true";

  /* ----------------------------------
     ENABLE KEYBOARD FOCUS
  ---------------------------------- */

  el.setAttribute(
    "tabindex",
    "0"
  );

  /* ----------------------------------
     FORWARD TAB NAVIGATION

     Used by:
     - dialogs
     - overlays
     - handlers
  ---------------------------------- */

  el.__forwardTab =
    (shiftKey = false) =>
    {
      debug(
        "[nav] forwardTab",
        {
          fieldId,
          shiftKey,

          loadId:
            viewerState.__loadId
        }
      );

      focusNextField(
        viewerState,
        fieldId,
        shiftKey
      );
    };

  /* ----------------------------------
     POINTER INTERACTION
  ---------------------------------- */

  el.addEventListener(
    "pointerdown",
    async (event) =>
    {
      debug(
        "[event] pointerdown",
        {
          fieldId,

          trusted:
            event.isTrusted
        }
      );

      event.stopPropagation();

      event.preventDefault();

      await dispatch(
        el,
        viewerState,
        fieldId,
        event,
        onCommit
      );
    }
  );

  /* ----------------------------------
     KEYBOARD INTERACTION
  ---------------------------------- */

  el.addEventListener(
    "keydown",
    async (event) =>
    {
      debug(
        "[event] keydown",
        {
          fieldId,

          key:
            event.key,

          trusted:
            event.isTrusted
        }
      );

      /* ------------------------------
         TAB NAVIGATION
      ------------------------------ */

      if (event.key === "Tab")
      {
        event.preventDefault();

        focusNextField(
          viewerState,
          fieldId,
          event.shiftKey
        );

        return;
      }

      /* ------------------------------
         ACTIVATE FIELD
      ------------------------------ */

      if (
        event.key === "Enter" ||
        event.key === " "
      )
      {
        event.preventDefault();

        await dispatch(
          el,
          viewerState,
          fieldId,
          event,
          onCommit
        );
      }
    }
  );
}

/* ==================================
   HANDLER DISPATCH
================================== */

/**
 * Dispatch field interaction handlers.
 *
 * IMPORTANT:
 * Handlers are evaluated in priority order.
 *
 * First matching handler terminates dispatch.
 */
async function dispatch(
  el,
  viewerState,
  fieldId,
  event,
  onCommit
)
{
  debugGroup(
    "[dispatch]"
  );

  debug({

    fieldId,

    type:
      event?.type,

    key:
      event?.key,

    trusted:
      event?.isTrusted,

    loadId:
      viewerState.__loadId
  });

  /* ----------------------------------
     HANDLER CONTEXT
  ---------------------------------- */

  const ctx = {

    el,

    event,

    state:
      viewerState,

    fieldId,

    /* ------------------------------
       COMMIT BRIDGE

       Allows:
       - external override
       - direct runtime commit
      ------------------------------ */

    commit: async (
      id,
      value
    ) =>
    {
      if (
        typeof onCommit ===
        "function"
      )
      {
        await onCommit(
          id,
          value
        );

        return;
      }

      await commit(
        viewerState,
        id,
        value
      );
    }
  };

  /* ----------------------------------
     BOOLEAN HANDLER
  ---------------------------------- */

  if (await handleBoolean(ctx))
  {
    debugGroupEnd();
    return;
  }

  /* ----------------------------------
     RADIO HANDLER
  ---------------------------------- */

  if (await handleRadio(ctx))
  {
    debugGroupEnd();
    return;
  }

  /* ----------------------------------
     SLIDER HANDLER
  ---------------------------------- */

  if (await handleSlider(ctx))
  {
    debugGroupEnd();
    return;
  }

  /* ----------------------------------
     DROPDOWN HANDLER
  ---------------------------------- */

  if (await handleDropdown(ctx))
  {
    debugGroupEnd();
    return;
  }

  /* ----------------------------------
     DATE HANDLER
  ---------------------------------- */

  if (await handleDate(ctx))
  {
    debugGroupEnd();
    return;
  }

  /* ----------------------------------
     TEXT HANDLER

     Fallback handler.
  ---------------------------------- */

  await handleText(ctx);

  debugGroupEnd();
}
