# Case: Analyzing a Large Workbook

You can upload an Excel workbook with tens of thousands of rows or more without pushing its entire contents into the model context. The assistant builds a local table profile, then uses structured queries for full-table aggregation, filtering, deduplication, pivoting, and file export; the model interprets your goal and explains the results.

## Prepare a real workbook

This chapter uses `large-query-table.xlsx`, which contains only fictional data. It has multiple worksheets, tens of thousands of rows, and numerous business columns, making it suitable for a workbook that exceeds a model's context. You can substitute your own `.xlsx` or legacy `.xls`.

Check first:

- Headers are clear, and date, number, and text columns are not misaligned.
- The data contains nothing that should not go to your selected model.
- You know the question, such as “aggregate amount by region and month and identify duplicate orders”.

## Upload and watch processing feedback

In the [Demo](/demo), click **Attach a file** in the composer and select the workbook. Its chip shows the file name, size, and **Doc text** type.

![A large workbook attachment and its Doc text label in the composer](/docs-assets/case-large-table/en/S-large-table-01-upload.png)

The attachment is written locally first; attaching it does not send it to the model by itself.

For a large file, the composer shows **processing attachments** feedback after sending while it writes, reads, or profiles the workbook. The state disappears when the user message is stored or preparation fails, without inventing a percentage.

![Attachment-processing feedback while the large workbook is prepared](/docs-assets/case-large-table/en/S-large-table-02-processing.png)

Do not click Send repeatedly while processing. Storage exhaustion, a damaged format, or a read failure produces a real reason.

## Compute against the full table locally

Ask a specific question, for example:

`Analyze this workbook: identify its sheets, row counts, and fields, then aggregate amount by region and month and point out anomalies.`

The assistant returns a profile of sheets, columns, types, and a small sample, then uses the query tool against the full table locally. You see computed results rather than the model reciting every row.

![The large-table profile and local aggregation run result](/docs-assets/case-large-table/en/S-large-table-03-local-query.png)

The profile, query, and aggregation can all be reviewed in the run flow. Sample run output; your actual output will differ.

This division avoids the accuracy, cost, and data-egress problems of sending batches to the model and asking it to sum them. Per-row semantic classification is a different task; local aggregation does not mean every form of text understanding happens offline.

## Multi-column filtering, deduplication, and pivoting

Specific conditions become structured parameters rather than uncontrolled SQL or code written by the model:

- Compound filters: `Only East and South China, completed status, dates in this quarter.`
- Multi-column deduplication: `Deduplicate by the combination of customer and order ID, then count.`
- Pivot: `Use region as rows, month as columns, and aggregate amount.`
- Follow-up: `From the previous result, also exclude test orders.`

![Multi-column filtering, deduplication, and pivot results for a large table](/docs-assets/case-large-table/en/S-large-table-04-filter-pivot.png)

Filters, deduplication keys, and aggregate dimensions should be visible in the result. Later queries on small and medium tables can reuse scanned content, while very large tables retain the bounded streaming path.

## Export full results and multiple sheets

The preview intentionally shows a bounded number of rows; **its size is not the export limit**. When you need the full result, ask explicitly:

`Put the regional summary, monthly details, and anomaly list into separate sheets, add a sheet explaining the calculation rules, and export one new Excel file.`

One query can write multiple result sets and an explanation page into the same workbook, while the model receives only a summary. The custom 10,000-row limit per sheet is gone; Excel's own 1,048,576-row limit and the artifact's overall size boundary still apply.

![An Excel artifact card produced with multiple sheets in one task](/docs-assets/case-large-table/en/S-large-table-05-multisheet-export.png)

The file card is the real artifact of this run; verify its name, format, and task before downloading.

## Open and independently verify the file

After downloading, open the workbook in a spreadsheet application and check at least:

1. Sheet names, order, and count match your request.
2. Pivot, detail, and anomaly row counts follow their respective rules.
3. Pick one region and independently calculate its total from the source data; it must match the export.
4. Numeric columns remain numeric, and formulas and the explanation sheet follow the task requirements.

![The exported multi-sheet workbook opened in a spreadsheet application](/docs-assets/case-large-table/en/S-large-table-06-opened-workbook.png)

Opening and spot-checking the result completes the loop from upload to delivery.

## Legacy XLS and other data sources

A legacy `.xls` workbook is converted in local memory for reading, with Chinese text, multiple sheets, numbers, and dates using the current Excel-reading path. The original is not rewritten, and styles, charts, images, comments, or macros are not promised to survive.

An `.xls` file is not an input for in-place template editing; save it as `.xlsx` when using a template. Encrypted, damaged, XLSB, XLSM, or SpreadsheetML 2003 XML files do not gain equivalent support from a similar extension.

Attachments can also come from an earlier user message in the same session, supported download records, session scratch, or a local workspace. Each source has its own authorization boundary; see [Attachments](#/docs/attachments), [Downloaded Files](#/docs/downloaded-files), [Workspace Tools](#/docs/workspace-tools), and [Local Workspaces](#/docs/local-workspaces).

## When something goes wrong

- **No state appears for a long time after upload**: check whether the composer is still processing; failures report storage, format, or read reasons.
- **The result looks like only the beginning was read**: ask for the table profile and current query, then explicitly request full-table aggregation or export.
- **The preview has only a few dozen rows**: previews are intentionally bounded; request a full export and verify it in the file.
- **Multi-column deduplication is not what you expected**: state the composite key, filter order, and empty-value handling, then run a comparison again.
- **A legacy XLS cannot be edited as a template**: save it as XLSX; reading support and in-place template editing are different capabilities.
- **Built-in queries are sufficient**: there is no need to create a workspace tool; that path is for specialized steps current tools cannot complete. See [Workspace Tools](#/docs/workspace-tools).
