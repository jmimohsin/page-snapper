# Page Snapper

Save a scrolling page as a single PNG or take the rows of an HTML table straight into a spreadsheet.

**Install** &nbsp; [Chrome Web Store](https://chromewebstore.google.com/detail/page-snapper/kaglggndebmnkdcodbjekfkiignehfad) · [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/mcdppclobligghbfkdjaaacekmibcijk) · [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/page-snapper1/) · [Coders Hub guide](https://coders-hub.com/extensions/page-snapper)

![A stock report and a detected nine-row table ready for CSV export](assets/chrome-store/screenshot-1280x800.png)

## Save a scrolling screenshot

1. Open the page and let images finish loading. Close any banners you want to leave out.
2. Choose **Capture Full Page PNG**. Keep the tab active while Page Snapper scrolls and stitches the visible frames.
3. Review the preview and save the PNG. Choose **Annotate / Crop** to open it in [Image Editor](https://coders-hub.com/tools/images/image-editor).

Capture spans the viewport width and up to **12,000 CSS pixels** vertically. If the main content scrolls inside a panel, Page Snapper can capture that panel. When scrolling stops early, check the status message and the bottom of the preview before sharing.

## Take a table into a spreadsheet

1. Choose **Scan Tables**. Match the table number and row count to the report. The example above has one header row and eight products.
2. Choose **Copy CSV** to paste the data elsewhere, or **.CSV** to save a file.
3. Use **Open in tool** to review columns in [CSV Viewer & Editor](https://coders-hub.com/tools/converters/csv-viewer-editor), work in [XLSX Studio](https://coders-hub.com/tools/pdf/xlsx-studio) or produce [JSON](https://coders-hub.com/tools/converters/csv-to-json).

The scan covers the first 12 visible HTML `<table>` elements. A chart, screenshot or grid built from `<div>` elements can look like a table without containing table rows. Check which rows the page has loaded before exporting a paginated report.

## Permissions and privacy

`activeTab` allows capture of the active viewport. `scripting` lets Page Snapper scroll the page and read tables when you start an action. Review screenshots and CSV files for private information before sharing.

**Open in tool** passes the chosen PNG or CSV to a Coders Hub tab through a temporary local record. The address contains a random token. The record expires after ten minutes and is removed on receipt or when the destination tab closes. The next transfer cleans up expired records.

## Test from source

In Chrome, enable Developer mode on the extensions page and choose **Load unpacked**. Select the folder containing [manifest.json](manifest.json). Try a long page with a small HTML table. Compare the bottom of the PNG to the last section and the CSV row count to the original table.

## Store artwork

[Popup screenshot · 1280 × 800](assets/chrome-store/screenshot-1280x800.png) · [Promotional tile · 440 × 280](assets/chrome-store/promo-440x280.png)

The screenshot shows the extension popup rendered with sample data on an illustrative page.

[Report an issue](https://github.com/jmimohsin/page-snapper/issues) · [Support Coders Hub](https://coders-hub.com/support)
