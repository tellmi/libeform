// implementations/web_importer/utils/dom.js

/**
 * Lightweight DOM helper utilities.
 *
 * Responsibilities:
 * - simplify repetitive DOM operations
 * - provide consistent utility wrappers
 * - centralize DOM-related helpers
 *
 * IMPORTANT:
 * These helpers intentionally remain:
 * - minimal
 * - framework-independent
 * - browser-native
 */

/* ==================================
   ELEMENT CREATION
================================== */

/**
 * Create DOM element.
 *
 * Optionally assigns textContent.
 */
export function el(tag, text)
{
    const node =
        document.createElement(tag);

    if (
        text !== undefined &&
        text !== null
    )
    {
        node.textContent =
            String(text);
    }

    return node;
}

/* ==================================
   TABLE HELPERS
================================== */

/**
 * Create table header cell.
 */
export function th(text)
{
    return el("th", text);
}

/**
 * Create table data cell.
 */
export function td(text)
{
    return el("td", text);
}

/* ==================================
   DOM QUERY HELPERS
================================== */

/**
 * Query single DOM element.
 */
export function $(selector, root = document)
{
    if (!selector)
    {
        return null;
    }

    return root.querySelector(selector);
}

/**
 * Query multiple DOM elements.
 */
export function $all(selector, root = document)
{
    if (!selector)
    {
        return [];
    }

    return Array.from(
        root.querySelectorAll(selector)
    );
}

/* ==================================
   CLASS HELPERS
================================== */

/**
 * Add CSS class.
 */
export function addClass(element, cls)
{
    if (element && cls)
    {
        element.classList.add(cls);
    }
}

/**
 * Remove CSS class.
 */
export function removeClass(element, cls)
{
    if (element && cls)
    {
        element.classList.remove(cls);
    }
}

/**
 * Toggle CSS class.
 */
export function toggleClass(
    element,
    cls,
    condition
)
{
    if (element && cls)
    {
        element.classList.toggle(
            cls,
            Boolean(condition)
        );
    }
}

/* ==================================
   SAFE HTML
================================== */

/**
 * Assign HTML content.
 *
 * IMPORTANT:
 * Centralized wrapper for possible
 * future sanitization policies.
 */
export function setHTML(element, html)
{
    if (!element)
    {
        return;
    }

    element.innerHTML =
        html || "";
}
