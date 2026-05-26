// viewer/handlers/boolean.js

/**
 * Boolean interaction handler.
 *
 * Responsibilities:
 * - detect boolean fields
 * - interpret user interaction
 * - commit canonical state updates
 *
 * IMPORTANT:
 * This handler ONLY:
 * - interprets interaction
 * - commits state mutations
 *
 * Rendering is delegated to:
 *
 *   render/updateFieldSVG.js
 *
 * IMPORTANT:
 * Canonical runtime state remains the
 * single source of truth.
 *
 * IMPORTANT:
 * Runtime field registries are scoped
 * by render target.
 */

export async function handleBoolean(
  ctx
)
{
  const {

    state,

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

  /* ----------------------------------
     VALIDATE FIELD TYPE
  ---------------------------------- */

  if (
    !field ||
    field.type !== "boolean"
  )
  {
    return false;
  }

  /* ----------------------------------
     RESOLVE CURRENT VALUE

     IMPORTANT:
     Values are always resolved from:
       canonical form.data
  ---------------------------------- */

  const current =
    Boolean(
      form.data?.[fieldId]
    );

  /* ----------------------------------
     POINTER INTERACTION
  ---------------------------------- */

  if (
    event.type === "pointerdown" ||
    event.type === "click"
  )
  {
    event.preventDefault();

    event.stopPropagation();

    await commit(
      fieldId,
      !current
    );

    return true;
  }

  /* ----------------------------------
     KEYBOARD INTERACTION
  ---------------------------------- */

  if (event.type === "keydown")
  {
    const isToggleKey =

      event.key === " " ||

      event.key === "Spacebar" ||

      event.key === "Enter";

    if (!isToggleKey)
    {
      return false;
    }

    event.preventDefault();

    event.stopPropagation();

    await commit(
      fieldId,
      !current
    );

    return true;
  }

  /* ----------------------------------
     NOT HANDLED
  ---------------------------------- */

  return false;
}
