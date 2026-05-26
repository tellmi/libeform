// implementations/web_viewer/handlers/slider.js

/**
 * Slider interaction handler.
 *
 * Responsibilities:
 * - detect slider widgets
 * - support pointer interaction
 * - support keyboard interaction
 * - support drag interaction
 * - commit canonical state updates
 *
 * IMPORTANT:
 * Slider interaction must NOT:
 * - steal page focus
 * - reset navigation order
 * - jump scroll position
 *
 * IMPORTANT:
 * Canonical runtime state remains the
 * single source of truth.
 *
 * IMPORTANT:
 * Runtime registries are render-target aware.
 */

import {
  getBBoxSafe
}
from "../../../libs/render/svg/getBBoxSafe.js";

import {
  clampSliderValue,
  sliderRatioToValue
}
from "../../../libs/runtime/input/sliderInput.js";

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
   SLIDER HANDLER
================================== */

/**
 * Handle slider interaction.
 */
export async function handleSlider(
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
     RESOLVE TARGET RUNTIME

     IMPORTANT:
     Runtime registries are scoped by:
       fieldMap[targetId][fieldId]
  ---------------------------------- */

  const runtime =
    state.ui
      ?.fieldMap
      ?.[targetId]
      ?.[fieldId];

  if (!runtime)
  {
    return false;
  }

  /* ----------------------------------
     RESOLVE FIELD
  ---------------------------------- */

  const field =
    runtime.field;

  if (
    field?.ui?.widget !==
    "slider"
  )
  {
    return false;
  }

  /* ----------------------------------
     RESOLVE SVG ROOT
  ---------------------------------- */

  const svg =
    el.ownerSVGElement;

  if (!svg)
  {
    return false;
  }

  /* ----------------------------------
     RESOLVE RANGE
  ---------------------------------- */

  const min =
    field.min ?? 0;

  const max =
    field.max ?? 100;

  const step =
    field.step ?? 1;

  /* ----------------------------------
     POINTER INTERACTION

     Unified interaction events.
  ---------------------------------- */

  if (

    event.type ===
      "pointerdown" ||

    event.type ===
      "mousedown"
  )
  {
    event.preventDefault();

    event.stopPropagation();

    const value =
      getSliderValueFromPointer(
        event,
        runtime,
        svg,
        min,
        max,
        step
      );

    await commit(
      fieldId,
      value
    );

    restoreFocus(el);

    /* ------------------------------
       ENABLE DRAG SUPPORT
    ------------------------------ */

    startSliderDrag({

      runtime,

      el,

      fieldId,

      svg,

      min,
      max,
      step,

      commit
    });

    return true;
  }

  /* ----------------------------------
     KEYBOARD INTERACTION
  ---------------------------------- */

  if (
    event.type === "keydown"
  )
  {
    const current =
      Number(
        state.form?.data?.[
          fieldId
        ]
      ) || min;

    /* ------------------------------
       LEFT / DOWN
    ------------------------------ */

    if (

      event.key ===
        "ArrowLeft" ||

      event.key ===
        "ArrowDown"
    )
    {
      event.preventDefault();

      await commit(
        fieldId,
        clampSliderValue(
          current - step,
          min,
          max
        )
      );

      restoreFocus(el);

      return true;
    }

    /* ------------------------------
       RIGHT / UP
    ------------------------------ */

    if (

      event.key ===
        "ArrowRight" ||

      event.key ===
        "ArrowUp"
    )
    {
      event.preventDefault();

      await commit(
        fieldId,
        clampSliderValue(
          current + step,
          min,
          max
        )
      );

      restoreFocus(el);

      return true;
    }

    /* ------------------------------
       PAGE DOWN
    ------------------------------ */

    if (
      event.key ===
      "PageDown"
    )
    {
      event.preventDefault();

      await commit(
        fieldId,
        clampSliderValue(
          current - step * 10,
          min,
          max
        )
      );

      restoreFocus(el);

      return true;
    }

    /* ------------------------------
       PAGE UP
    ------------------------------ */

    if (
      event.key ===
      "PageUp"
    )
    {
      event.preventDefault();

      await commit(
        fieldId,
        clampSliderValue(
          current + step * 10,
          min,
          max
        )
      );

      restoreFocus(el);

      return true;
    }

    /* ------------------------------
       HOME
    ------------------------------ */

    if (event.key === "Home")
    {
      event.preventDefault();

      await commit(
        fieldId,
        min
      );

      restoreFocus(el);

      return true;
    }

    /* ------------------------------
       END
    ------------------------------ */

    if (event.key === "End")
    {
      event.preventDefault();

      await commit(
        fieldId,
        max
      );

      restoreFocus(el);

      return true;
    }

    /* ------------------------------
       ENTER

       IMPORTANT:
       Keeps focus stable without
       changing value.
    ------------------------------ */

    if (event.key === "Enter")
    {
      event.preventDefault();

      restoreFocus(el);

      return true;
    }
  }

  /* ----------------------------------
     NOT HANDLED
  ---------------------------------- */

  return false;
}

/* ==================================
   DRAG SUPPORT
================================== */

/**
 * Enable continuous slider dragging.
 */
function startSliderDrag({

  runtime,

  el,

  fieldId,

  svg,

  min,
  max,
  step,

  commit
})
{
  let dragging =
    true;

  /* ----------------------------------
     POINTER MOVE
  ---------------------------------- */

  async function onMove(
    moveEvent
  )
  {
    if (!dragging)
    {
      return;
    }

    const value =
      getSliderValueFromPointer(
        moveEvent,
        runtime,
        svg,
        min,
        max,
        step
      );

    await commit(
      fieldId,
      value
    );

    restoreFocus(el);
  }

  /* ----------------------------------
     POINTER RELEASE
  ---------------------------------- */

  function onUp()
  {
    dragging = false;

    window.removeEventListener(
      "pointermove",
      onMove
    );

    window.removeEventListener(
      "pointerup",
      onUp
    );

    window.removeEventListener(
      "mousemove",
      onMove
    );

    window.removeEventListener(
      "mouseup",
      onUp
    );

    restoreFocus(el);
  }

  /* ----------------------------------
     POINTER EVENTS
  ---------------------------------- */

  window.addEventListener(
    "pointermove",
    onMove
  );

  window.addEventListener(
    "pointerup",
    onUp
  );

  /* ----------------------------------
     LEGACY FALLBACK EVENTS
  ---------------------------------- */

  window.addEventListener(
    "mousemove",
    onMove
  );

  window.addEventListener(
    "mouseup",
    onUp
  );
}

/* ==================================
   POINTER → VALUE
================================== */

/**
 * Convert pointer position into slider value.
 *
 * IMPORTANT:
 * Geometry must resolve from:
 * - runtime.geometryNode
 * - primitive SVG geometry
 *
 * NEVER use group bbox geometry.
 */
function getSliderValueFromPointer(
  event,
  runtime,
  svg,
  min,
  max,
  step
)
{
  /* ----------------------------------
     RESOLVE GEOMETRY
  ---------------------------------- */

  const geometry =

    runtime.geometryNode ||

    runtime.group?.querySelector(
      "rect, line"
    );

  if (!geometry)
  {
    return min;
  }

  const bbox =
    getBBoxSafe(
      geometry
    );

  /* ----------------------------------
     VALIDATE GEOMETRY
  ---------------------------------- */

  if (
    !bbox ||
    bbox.width <= 0
  )
  {
    return min;
  }

  /* ----------------------------------
     RESOLVE POINTER POSITION
  ---------------------------------- */

  const point =
    svg.createSVGPoint();

  point.x =
    event.clientX;

  point.y =
    event.clientY;

  const matrix =
    svg.getScreenCTM();

  if (!matrix)
  {
    return min;
  }

  const cursor =
    point.matrixTransform(
      matrix.inverse()
    );

  /* ----------------------------------
     NORMALIZE RATIO
  ---------------------------------- */

  const ratio =
    clampSliderValue(
      (
        cursor.x - bbox.x
      ) / bbox.width,
      0,
      1
    );

  /* ----------------------------------
     CONVERT TO VALUE
  ---------------------------------- */

  return sliderRatioToValue(
    ratio,
    {
      min,
      max,
      step
    }
  );
}

/* ==================================
   FOCUS RESTORATION
================================== */

/**
 * Restore focus without scroll jumps.
 */
function restoreFocus(
  el
)
{
  queueMicrotask(
    () =>
    {
      el?.focus?.({
        preventScroll: true
      });
    }
  );
}
