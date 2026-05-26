// implementations/web_viewer/handlers/radio.js

/**
 * Radio interaction handler.
 *
 * Responsibilities:
 * - detect radio option groups
 * - preserve focus stability
 * - support keyboard navigation
 * - commit canonical values
 *
 * IMPORTANT:
 * Runtime registries are render-target aware.
 *
 * IMPORTANT:
 * Canonical runtime state remains the
 * single source of truth.
 *
 * IMPORTANT:
 * This handler intentionally prevents:
 * - page jumps
 * - focus loss
 * - scroll resets during rerender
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
   RADIO HANDLER
================================== */

/**
 * Handle radio interaction.
 */
export async function handleRadio(
  ctx
)
{
  const {

    state,

    el,

    fieldId,

    event,

    commit,

    /* ----------------------------------
       TARGET-AWARE RUNTIME

       Default:
       - live
    ---------------------------------- */

    targetId = "live"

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
     VALIDATE RADIO NODE
  ---------------------------------- */

  if (
    !el.hasAttribute(
      "data-eform-value"
    )
  )
  {
    return false;
  }

  /* ----------------------------------
     RESOLVE TARGET REGISTRY

     IMPORTANT:
     Registries are target-scoped.

     Example:
       fieldMap.live
       fieldMap.export
  ---------------------------------- */

  const registry =
    state.ui
      ?.fieldMap
      ?.[targetId]
      ?.[fieldId];

  const field =
    registry?.field;

  if (!field)
  {
    return false;
  }

  /* ----------------------------------
     RESOLVE RADIO OPTIONS
  ---------------------------------- */

  const options =
    getRadioOptions(
      el,
      fieldId,
      field
    );

  if (!options.length)
  {
    return false;
  }

  /* ----------------------------------
     RESOLVE CURRENT OPTION VALUE
  ---------------------------------- */

  let value =
    el.getAttribute(
      "data-eform-value"
    );

  if (
    field.type === "number"
  )
  {
    value =
      Number(value);
  }

  const doc =
    el.ownerDocument;

  /* ----------------------------------
     POINTER INTERACTION

     Unified interaction event.
  ---------------------------------- */

  if (
    event.type ===
    "pointerdown"
  )
  {
    event.preventDefault();

    event.stopPropagation();

    await commit(
      fieldId,
      value
    );

    restoreFocus(el);

    return true;
  }

  /* ----------------------------------
     KEYBOARD FILTER
  ---------------------------------- */

  if (
    event.type !==
    "keydown"
  )
  {
    return false;
  }

  /* ----------------------------------
     RESOLVE ACTIVE OPTION INDEX
  ---------------------------------- */

  const currentIndex =
    options.findIndex(
      (option) =>
        option.el ===
        doc.activeElement
    );

  let index =

    currentIndex === -1

      ? options.findIndex(
          (option) =>
            option.value ===
            form.data?.[fieldId]
        )

      : currentIndex;

  if (index < 0)
  {
    index = 0;
  }

  /* ----------------------------------
     TAB NAVIGATION INSIDE GROUP
  ---------------------------------- */

  if (
    event.key === "Tab"
  )
  {
    const nextIndex =

      event.shiftKey
        ? index - 1
        : index + 1;

    if (
      nextIndex >= 0 &&
      nextIndex <
        options.length
    )
    {
      event.preventDefault();

      const next =
        options[nextIndex];

      await commit(
        fieldId,
        next.value
      );

      restoreFocus(
        next.el
      );

      return true;
    }

    return false;
  }

  /* ----------------------------------
     NEXT OPTION
  ---------------------------------- */

  if (

    event.key ===
      "ArrowRight" ||

    event.key ===
      "ArrowDown"
  )
  {
    event.preventDefault();

    index =
      (index + 1) %
      options.length;

    const next =
      options[index];

    await commit(
      fieldId,
      next.value
    );

    restoreFocus(
      next.el
    );

    return true;
  }

  /* ----------------------------------
     PREVIOUS OPTION
  ---------------------------------- */

  if (

    event.key ===
      "ArrowLeft" ||

    event.key ===
      "ArrowUp"
  )
  {
    event.preventDefault();

    index =
      (
        index -
        1 +
        options.length
      ) % options.length;

    const prev =
      options[index];

    await commit(
      fieldId,
      prev.value
    );

    restoreFocus(
      prev.el
    );

    return true;
  }

  /* ----------------------------------
     ACTIVATE CURRENT OPTION
  ---------------------------------- */

  if (

    event.key ===
      "Enter" ||

    event.key === " "
  )
  {
    event.preventDefault();

    await commit(
      fieldId,
      value
    );

    restoreFocus(el);

    return true;
  }

  /* ----------------------------------
     NOT HANDLED
  ---------------------------------- */

  return false;
}

/* ==================================
   RADIO OPTIONS
================================== */

/**
 * Resolve radio option group.
 *
 * IMPORTANT:
 * Option groups are resolved from:
 *
 *   data-eform-field
 *
 * and:
 *
 *   data-eform-value
 */
function getRadioOptions(
  el,
  fieldId,
  field
)
{
  const doc =
    el.ownerDocument;

  const nodes =
    doc.querySelectorAll(
      `[data-eform-field="${fieldId}"][data-eform-value]`
    );

  return Array
    .from(nodes)
    .map((node) =>
    {
      let value =
        node.getAttribute(
          "data-eform-value"
        );

      if (
        field.type ===
        "number"
      )
      {
        value =
          Number(value);
      }

      return {
        el: node,
        value
      };
    });
}

/* ==================================
   FOCUS RESTORATION
================================== */

/**
 * Restore DOM focus safely.
 *
 * IMPORTANT:
 * preventScroll avoids jump-to-top
 * after recompute/rerender cycles.
 */
function restoreFocus(
  el
)
{
  if (

    !el ||

    !el.isConnected ||

    typeof el.focus !==
      "function"
  )
  {
    return;
  }

  queueMicrotask(
    () =>
    {
      if (!el.isConnected)
      {
        return;
      }

      try
      {
        el.focus({
          preventScroll: true
        });
      }

      catch
      {
        el.focus();
      }
    }
  );
}
