# Page Snapper

Save a long page as a PNG or extract an HTML table as CSV.

## Capture the page

Open a page, keep its tab active, and choose **Capture Full Page PNG**. Review the preview before saving.

## Work with tables

Choose **Scan Tables**, then copy CSV or download a `.csv` file for any of the first 12 visible HTML tables on the page.

## Permissions

- `activeTab` — grants temporary access to capture the visible viewport of the active tab when you click the action.
- `scripting` — scrolls the page to stitch sections and reads visible `<table>` elements only on explicit user click.

## Data and limits

Capture covers the viewport width and up to 12,000 CSS pixels vertically. When a page scrolls inside a panel rather than the window, that panel is captured. If a page cannot scroll, or stops scrolling early, the extension saves what it could reach and says so.

## Open captured content in tools

Choose **Open in tool** for SVGs or CSV tables. Page Snapper’s **Annotate / Crop** sends the actual PNG to Image Editor. Transfers stay in the browser: a random token, not file content, appears in the address. A local background worker keeps a temporary record for up to ten minutes; it is deleted after receipt or when the destination tab closes, and expired records are cleaned on the next transfer. Website access is limited to Coders Hub tool pages for receiving files, not all websites. No uploads or extra all-sites access are used. Install the updated extension and use the updated published tools together.
