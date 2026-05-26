// implementations/web_viewer/ui/overlay/lifecycle.js

/**
 * Overlay interaction lifecycle management.
 *
 * Responsibilities:
 * - manage active editor sessions
 * - guarantee singleton interaction state
 * - coordinate overlay cleanup
 * - preserve stable focus behavior
 * - support keyboard navigation forwarding
 *
 * IMPORTANT:
 * Only ONE active interaction session
 * may exist at a time.
 *
 * IMPORTANT:
 * This system intentionally avoids:
 * - synthetic DOM events
 * - implicit editor activation
 * - synchronous focus restoration
 *
 * Prevents:
 * - blur loops
 * - focus races
 * - overlay duplication
 * - stale interaction state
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
   ACTIVE INTERACTION
================================== */

/**
 * Singleton interaction session.
 *
 * Structure:
 *
 * {
 *   close()
 * }
 */
let activeInteraction =
  null;

/* ==================================
   OPEN INTERACTION
================================== */

/**
 * Open detached interaction session.
 *
 * setupFn receives:
 *
 * (
 *   close,
 *   forwardTab
 * ) => cleanupFn
 *
 * cleanupFn is optional.
 */
export function openInteraction(
  targetEl,
  setupFn
)
{
  /* ----------------------------------
     CLOSE PREVIOUS INTERACTION

     IMPORTANT:
     Replaced interactions must NOT:
     - restore previous focus
     - reopen stale overlays
     - interrupt new pointer events

     Asynchronous teardown prevents:
     - blur/commit races
     - pointerdown conflicts
     - stale cleanup overlap
  ---------------------------------- */

  if (activeInteraction)
  {
    const previousInteraction =
      activeInteraction;

    queueMicrotask(
      () =>
      {
        previousInteraction?.close({

          restoreFocus: false
        });
      }
    );
  }

  let cleanupFn =
    null;

  let closed =
    false;

  const interaction = {
    close
  };

  /* ----------------------------------
     CLOSE INTERACTION
  ---------------------------------- */

  function close(
    options = {}
  )
  {
    const {
      restoreFocus = true
    } = options;

    if (closed)
    {
      return;
    }

    closed = true;

    debug(
      "[interaction] close"
    );

    /* ------------------------------
       CLEANUP SESSION

       IMPORTANT:
       Cleanup MUST execute even for:
       - replaced overlays
       - stale interactions

       Prevents:
       - orphan overlays
       - detached editors
       - leaked listeners
    ------------------------------ */

    try
    {
      cleanupFn?.();
    }

    catch (err)
    {
      console.warn(
        "[interaction] cleanup failed",
        err
      );
    }

    /* ------------------------------
       STALE INTERACTION GUARD

       IMPORTANT:
       Prevent stale sessions from:
       - resetting activeInteraction
       - restoring focus
    ------------------------------ */

    if (
      activeInteraction !==
      interaction
    )
    {
      return;
    }

    activeInteraction =
      null;

    /* ------------------------------
       RESTORE FOCUS

       IMPORTANT:
       Delayed restoration prevents:
       - layout races
       - overlay teardown conflicts
       - scroll jumps
    ------------------------------ */

    if (

      restoreFocus &&

      targetEl &&

      typeof targetEl.focus ===
        "function"
    )
    {
      requestAnimationFrame(
        () =>
        {
          try
          {
            targetEl.focus({

              preventScroll:
                true
            });
          }

          catch
          {
            /* ignore focus failures */
          }
        }
      );
    }
  }

  /* ----------------------------------
     TAB FORWARDING

     IMPORTANT:
     Never synthesize keyboard events.

     Navigation uses direct hooks only.
  ---------------------------------- */

  function forwardTab(
    shiftKey = false
  )
  {
    queueMicrotask(
      () =>
      {
        try
        {
          targetEl?.focus?.({

            preventScroll:
              true
          });

          targetEl?.__forwardTab?.(
            shiftKey
          );
        }

        catch (err)
        {
          console.warn(
            "[interaction] forwardTab failed",
            err
          );
        }
      }
    );
  }

  /* ----------------------------------
     INITIALIZE SESSION
  ---------------------------------- */

  cleanupFn =
    setupFn(
      close,
      forwardTab
    ) || null;

  activeInteraction =
    interaction;

  debug(
    "[interaction] opened"
  );
}

/* ==================================
   CLOSE ACTIVE INTERACTION
================================== */

/**
 * Close current active interaction.
 */
export function closeInteraction()
{
  activeInteraction?.close();
}

/* ==================================
   QUERY INTERACTION STATE
================================== */

/**
 * Check whether interaction session exists.
 */
export function hasActiveInteraction()
{
  return activeInteraction !== null;
}
