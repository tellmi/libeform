// implementations/web_importer/ui/explorer.js

/**
 * File explorer for imported eForm containers.
 *
 * Responsibilities:
 * - list embedded container files
 * - provide lightweight file inspection
 * - expose ZIP container structure
 *
 * IMPORTANT:
 * This explorer is intentionally read-only.
 *
 * IMPORTANT:
 * The importer operates on canonical ZIP state:
 *
 *   form.zip
 *
 * provided by the core pipeline.
 */

import { listFiles } from "../../../libs/core/container/zip.js";

/**
 * Render flat container file listing.
 */
export function renderExplorer(form)
{
    const container =
        document.getElementById("fileExplorer");

    if (!container)
    {
        return;
    }

    container.innerHTML = "";

    /* ----------------------------------
       VALIDATE ZIP STATE
    ---------------------------------- */

    if (!form?.zip)
    {
        container.innerHTML =
            "<div style='color:#888'>No files</div>";

        return;
    }

    /* ----------------------------------
       READ CONTAINER FILES
    ---------------------------------- */

    const files =
        listFiles(form.zip);

    if (
        !Array.isArray(files) ||
        files.length === 0
    )
    {
        container.innerHTML =
            "<div style='color:#888'>No files</div>";

        return;
    }

    /* ----------------------------------
       RENDER FILE ENTRIES
    ---------------------------------- */

    files.forEach(({ path, file }) =>
    {
        const el =
            document.createElement("div");

        el.textContent =
            path;

        el.classList.add("file");

        /* ------------------------------
           FILE PREVIEW
        ------------------------------ */

        el.onclick = async () =>
        {
            try
            {
                const content =
                    await file.async("string");

                showFileDialog(
                    path,
                    content
                );
            }
            catch (e)
            {
                console.warn(
                    "Failed to read file:",
                    path,
                    e
                );
            }
        };

        container.appendChild(el);
    });
}

/* ==================================
   TREE RENDERING
================================== */

/**
 * Recursive tree renderer.
 *
 * IMPORTANT:
 * Currently unused.
 *
 * Preserved for possible future:
 * - hierarchical ZIP navigation
 * - collapsible directory trees
 * - richer explorer UI
 */
function renderNode(node, parent)
{
    Object.entries(node)
        .forEach(([name, value]) =>
    {
        const el =
            document.createElement("div");

        el.textContent =
            name;

        /* ------------------------------
           FILE NODE
        ------------------------------ */

        if (value && value._file)
        {
            el.classList.add("file");

            el.onclick = async () =>
            {
                try
                {
                    const content =
                        await value._file
                            .async("string");

                    showFileDialog(
                        name,
                        content
                    );
                }
                catch (e)
                {
                    console.warn(
                        "Failed to read file:",
                        name,
                        e
                    );
                }
            };
        }

        /* ------------------------------
           DIRECTORY NODE
        ------------------------------ */

        else
        {
            el.classList.add("folder");

            el.onclick = () =>
            {
                parent.innerHTML = "";

                renderNode(
                    value,
                    parent
                );
            };
        }

        parent.appendChild(el);
    });
}

/* ==================================
   FILE PREVIEW
================================== */

/**
 * Lightweight text preview dialog.
 *
 * IMPORTANT:
 * Preview displays complete file contents.
 */
function showFileDialog(name, content)
{
    const safeContent =
        typeof content === "string"
            ? content
            : "";

    let dialog =
        document.getElementById(
            "eformFilePreviewDialog"
        );

    if (!dialog)
    {
        dialog =
            document.createElement("dialog");

        dialog.id =
            "eformFilePreviewDialog";

        dialog.style.width =
            "90vw";

        dialog.style.height =
            "90vh";

        dialog.style.padding =
            "0";

        dialog.innerHTML =
            `
            <div
                style="
                    display:flex;
                    flex-direction:column;
                    width:100%;
                    height:100%;
                "
            >
                <div
                    style="
                        display:flex;
                        justify-content:space-between;
                        align-items:center;
                        padding:10px;
                        border-bottom:1px solid #ccc;
                        background:#f5f5f5;
                    "
                >
                    <strong id="eformFilePreviewTitle"></strong>

                    <button
                        id="eformFilePreviewClose"
                    >
                        Close
                    </button>
                </div>

                <textarea
                    id="eformFilePreviewContent"
                    readonly
                    style="
                        flex:1;
                        width:100%;
                        border:none;
                        resize:none;
                        padding:10px;
                        box-sizing:border-box;
                        font-family:monospace;
                        white-space:pre;
                    "
                ></textarea>
            </div>
            `;

        document.body.appendChild(
            dialog
        );

        dialog
            .querySelector(
                "#eformFilePreviewClose"
            )
            .addEventListener(
                "click",
                () =>
            {
                dialog.close();
            });
    }

    dialog
        .querySelector(
            "#eformFilePreviewTitle"
        )
        .textContent =
            name;

    dialog
        .querySelector(
            "#eformFilePreviewContent"
        )
        .value =
            safeContent;

    dialog.showModal();
}
