// implementations/web_viewer/export/download.js

/**
 * Browser download utilities.
 *
 * Responsibilities:
 * - trigger client-side downloads
 * - manage temporary object URLs
 * - ensure proper resource cleanup
 *
 * IMPORTANT:
 * Downloads are fully client-side.
 *
 * No backend infrastructure is required.
 */

/**
 * Trigger browser download for Blob content.
 *
 * Parameters:
 * - blob:
 *     downloadable binary/text content
 *
 * - filename:
 *     suggested download filename
 */
export function downloadBlob(
  blob,
  filename
)
{
  /* ----------------------------------
     CREATE OBJECT URL
  ---------------------------------- */

  const url =
    URL.createObjectURL(
      blob
    );

  /* ----------------------------------
     CREATE TEMPORARY LINK
  ---------------------------------- */

  const a =
    document.createElement(
      "a"
    );

  a.href =
    url;

  a.download =
    filename;

  /* ----------------------------------
     TRIGGER DOWNLOAD
  ---------------------------------- */

  document.body.appendChild(
    a
  );

  a.click();

  a.remove();

  /* ----------------------------------
     RELEASE OBJECT URL

     Delayed revocation avoids race
     conditions in some browsers.
  ---------------------------------- */

  setTimeout(
    () =>
    {
      URL.revokeObjectURL(
        url
      );
    },
    1000
  );
}
