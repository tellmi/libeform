// implementations/web_importer/ui/reporterDialog.js

/**
 * Generic reporter dialog.
 *
 * Used for:
 * - ContainerValidationReporter
 * - SanitizationReporter
 * - FormIntegrityReporter
 *
 * IMPORTANT:
 * This dialog is the canonical
 * diagnostics UI for the importer.
 */

class ReporterDialog
{
    constructor()
    {
        this.ensureDOM();
    }

    /* ==================================
       DOM INITIALIZATION
    ================================== */

    ensureDOM()
    {
        if (
            document.getElementById(
                "reporterDialog"
            )
        )
        {
            return;
        }

        const overlay =
            document.createElement(
                "div"
            );

        overlay.id =
            "reporterDialog";

        overlay.innerHTML =

`
<div id="reporterDialogContent">

    <div id="reporterDialogHeader">

        <h2 id="reporterDialogTitle">
            Report
        </h2>

        <button id="reporterDialogClose">
            Close
        </button>

    </div>

    <div id="reporterDialogBody"></div>

    <div id="reporterDialogFooter">

        <button id="reporterDialogCopy">
            Copy Report
        </button>

        <button id="reporterDialogExport">
            Export Report
        </button>

    </div>

</div>
`;

        document.body.appendChild(
            overlay
        );

        overlay
            .querySelector(
                "#reporterDialogClose"
            )
            .addEventListener(
                "click",
                () =>
            {
                this.hide();
            });

        overlay
            .addEventListener(
                "click",
                (event) =>
            {
                if (
                    event.target ===
                    overlay
                )
                {
                    this.hide();
                }
            });
    }

    /* ==================================
       SHOW REPORT
    ================================== */

    showReport(
        {
            title = "Report",

            fileName = "",

            report = {},

            exportFileName =
                "report.json"
        } = {}
    )
    {
        this.ensureDOM();

        const dialog =
            document.getElementById(
                "reporterDialog"
            );

        const body =
            document.getElementById(
                "reporterDialogBody"
            );

        const titleElement =
            document.getElementById(
                "reporterDialogTitle"
            );

        body.innerHTML = "";

        const normalizedReport = {

            reportVersion:
                report?.reportVersion ?? 1,

            status:
                report?.status ?? "unknown",

            message:
                report?.message ?? "",

            issueCount:
                report?.issueCount ?? 0,

            issues:
                Array.isArray(
                    report?.issues
                )
                    ? report.issues
                    : []
        };

        const verdictClass =
            this.getVerdictClass(
                normalizedReport.status
            );

        const verdictLabel =
            String(
                normalizedReport.status
            )
            .toUpperCase();

        titleElement.innerHTML =

        `
        ${this.escapeHTML(
            title
        )}

        <span
            class="
                reporterVerdict
                ${verdictClass}
            "
        >
            ${this.escapeHTML(
                verdictLabel
            )}
        </span>
        `;

        /* ------------------------------
           FILE
        ------------------------------ */

        const fileInfo =
            document.createElement(
                "div"
            );

        fileInfo.style.marginBottom =
            "15px";

        fileInfo.innerHTML =

`
<strong>File:</strong>
${this.escapeHTML(fileName)}
`;

        body.appendChild(
            fileInfo
        );

        /* ------------------------------
           METADATA
        ------------------------------ */

        const metadata =
            document.createElement(
                "div"
            );

        metadata.className =
            "reporterMetadata";

        metadata.innerHTML =

`
<div>
    <strong>Report version:</strong>
    ${this.escapeHTML(
        normalizedReport.reportVersion
    )}
</div>

<div>
    <strong>Status:</strong>
    ${this.escapeHTML(
        normalizedReport.status
    )}
</div>

<div>
    <strong>Issue count:</strong>
    ${this.escapeHTML(
        normalizedReport.issueCount
    )}
</div>

<div style="margin-top:8px;">
    ${this.escapeHTML(
        normalizedReport.message
    )}
</div>
`;

        body.appendChild(
            metadata
        );

        /* ------------------------------
           ISSUES
        ------------------------------ */

        for (
            const issue
            of normalizedReport.issues
        )
        {
            body.appendChild(
                this.createIssueElement(
                    issue
                )
            );
        }

        /* ------------------------------
           COPY
        ------------------------------ */

        const copyButton =
            document.getElementById(
                "reporterDialogCopy"
            );

        copyButton.onclick =
            async () =>
        {
            try
            {
                await navigator.clipboard
                    .writeText(

                        JSON.stringify(
                            normalizedReport,
                            null,
                            2
                        )
                    );

                copyButton.textContent =
                    "Copied!";

                setTimeout(
                    () =>
                    {
                        copyButton.textContent =
                            "Copy Report";
                    },
                    1500
                );
            }
            catch (error)
            {
                console.error(
                    "Clipboard copy failed",
                    error
                );
            }
        };

        /* ------------------------------
           EXPORT
        ------------------------------ */

        const exportButton =
            document.getElementById(
                "reporterDialogExport"
            );

        exportButton.onclick =
            () =>
        {
            const blob =
                new Blob(
                    [
                        JSON.stringify(
                            normalizedReport,
                            null,
                            2
                        )
                    ],
                    {
                        type:
                            "application/json"
                    }
                );

            const url =
                URL.createObjectURL(
                    blob
                );

            const anchor =
                document.createElement(
                    "a"
                );

            anchor.href =
                url;

            anchor.download =
                exportFileName;

            anchor.click();

            URL.revokeObjectURL(
                url
            );
        };

        dialog.style.display =
            "flex";
    }

    /* ==================================
       ISSUE RENDERING
    ================================== */

    createIssueElement(
        issue
    )
    {
        const wrapper =
            document.createElement(
                "div"
            );

        wrapper.className =
            "reporterIssue";

        const severityClass =

            issue.severity ===
            "critical"

                ? "reporterSeverityCritical"

            : issue.severity ===
              "warning"

                ? "reporterSeverityWarning"

            : "reporterSeverityInfo";

        wrapper.innerHTML =

    `
    <div>
        <strong>ID:</strong>
        ${this.escapeHTML(
            issue.id || ""
        )}
    </div>

    <div>
        <strong>Category:</strong>
        <span class="reporterCategory">
            ${this.escapeHTML(
                issue.category || "unknown"
            )}
        </span>
    </div>

    <div>
        <strong>Severity:</strong>
        <span class="
            reporterSeverity
            ${severityClass}
        ">
            ${this.escapeHTML(
                issue.severity || "info"
            )}
        </span>
    </div>

    <div>
        <strong>Source:</strong>
        ${this.escapeHTML(
            issue.source || ""
        )}
    </div>

    <div>
        <strong>Field:</strong>
        ${this.escapeHTML(
            issue.field || ""
        )}
    </div>

    <div>
        <strong>Message:</strong>
        ${this.escapeHTML(
            issue.message || ""
        )}
    </div>
    `;

        if (
            issue.fragment
        )
        {
            const pre =
                document.createElement(
                    "pre"
                );

            pre.textContent =
                issue.fragment;

            wrapper.appendChild(
                pre
            );
        }

        return wrapper;
    }

    /* ==================================
       HIDE
    ================================== */

    hide()
    {
        const dialog =
            document.getElementById(
                "reporterDialog"
            );

        if (dialog)
        {
            dialog.style.display =
                "none";
        }
    }

    /* ==================================
       HTML ESCAPING
    ================================== */

    escapeHTML(value)
    {
        return String(value)

            .replace(
                /&/g,
                "&amp;"
            )

            .replace(
                /</g,
                "&lt;"
            )

            .replace(
                />/g,
                "&gt;"
            )

            .replace(
                /"/g,
                "&quot;"
            )

            .replace(
                /'/g,
                "&#039;"
            );
    }
    
    /* ==================================
       GET REPORT VERDICT
    ================================== */
    getVerdictClass(
        status
    )
    {
        switch (status)
        {
            case "rejected":
                return "reporterVerdictRejected";

            case "sanitized":
                return "reporterVerdictSanitized";

            case "clean":
                return "reporterVerdictClean";

            case "warning":
                return "reporterVerdictWarning";

            case "error":
                return "reporterVerdictError";

            default:
                return "reporterVerdictUnknown";
        }
    }
}

window.EFORM_REPORTER_UI =
    new ReporterDialog();
