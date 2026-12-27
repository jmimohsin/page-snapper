const captureFullBtn = document.getElementById("captureFullBtn");
const snapStatus = document.getElementById("snapStatus");
const previewBox = document.getElementById("previewBox");
const previewImg = document.getElementById("previewImg");
const downloadPng = document.getElementById("downloadPng");
const scanTablesBtn = document.getElementById("scanTablesBtn");
const tableList = document.getElementById("tableList");
let capturedData = null;

function flashCopied(btn, label) {
  btn.textContent = "Copied!";
  btn.classList.add("copied");
  clearTimeout(btn._copyTimer);
  btn._copyTimer = setTimeout(() => {
    btn.textContent = label;
    btn.classList.remove("copied");
  }, 1200);
}

// Runs in the page: finds what actually scrolls and pauses snapping/smooth scrolling.
function snapPrepare() {
  const root = document.scrollingElement || document.documentElement;
  const vw = window.innerWidth,
    vh = window.innerHeight;
  const saved = [];
  const seen = new Set();
  const properties = ["scroll-snap-type", "scroll-behavior", "overflow-anchor"];
  const neutralize = (el) => {
    if (!el || !el.style || seen.has(el)) return;
    seen.add(el);
    saved.push([
      el,
      properties.map((name) => [
        name,
        el.style.getPropertyValue(name),
        el.style.getPropertyPriority(name),
      ]),
    ]);
    for (const name of properties)
      el.style.setProperty(name, name === "scroll-behavior" ? "auto" : "none", "important");
  };
  const moves = (get, set) => {
    const start = get();
    set(start + 2);
    let moved = Math.abs(get() - start) > 0.5;
    if (!moved) {
      set(start - 2);
      moved = Math.abs(get() - start) > 0.5;
    }
    set(start);
    return moved;
  };
  const state = { saved, el: null, x: window.scrollX, y: window.scrollY, top: 0, left: 0 };
  window.__chSnap = state;
  neutralize(document.documentElement);
  neutralize(document.body);
  const base = { vw, vh, region: { x: 0, y: 0, w: vw, h: vh } };
  const windowScrolls =
    root.scrollHeight - vh > 1 &&
    moves(
      () => window.scrollY,
      (top) => window.scrollTo({ left: window.scrollX, top, behavior: "instant" }),
    );
  if (windowScrolls) return { ...base, mode: "window", total: root.scrollHeight };

  // The window itself does not move: look for the main scrolling panel instead.
  const candidates = [];
  for (const el of document.querySelectorAll("*")) {
    if (el.clientHeight < 80 || el.scrollHeight - el.clientHeight <= 1) continue;
    if (!/auto|scroll|overlay/.test(getComputedStyle(el).overflowY)) continue;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, rect.left + el.clientLeft),
      y = Math.max(0, rect.top + el.clientTop);
    const w = Math.min(vw, rect.left + el.clientLeft + el.clientWidth) - x,
      h = Math.min(vh, rect.top + el.clientTop + el.clientHeight) - y;
    if (w < 80 || h < 80) continue;
    candidates.push({ el, region: { x, y, w, h } });
  }
  candidates.sort((a, b) => b.region.w * b.region.h - a.region.w * a.region.h);
  for (const { el, region } of candidates.slice(0, 6)) {
    for (let node = el; node; node = node.parentElement) neutralize(node);
    if (
      !moves(
        () => el.scrollTop,
        (top) => {
          el.scrollTop = top;
        },
      )
    )
      continue;
    state.el = el;
    state.top = el.scrollTop;
    state.left = el.scrollLeft;
    return {
      ...base,
      mode: "panel",
      region,
      total: el.scrollHeight - el.clientHeight + region.h,
    };
  }
  return {
    ...base,
    mode: "static",
    total: Math.min(root.scrollHeight, vh),
    locked: root.scrollHeight - vh > 1,
  };
}

// Runs in the page: moves to a position and waits for the page to paint there.
async function snapScroll(pos) {
  const state = window.__chSnap;
  if (state && state.el) state.el.scrollTop = pos;
  else window.scrollTo({ left: 0, top: pos, behavior: "instant" });
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

function snapPosition() {
  const state = window.__chSnap;
  return state && state.el ? state.el.scrollTop : window.scrollY;
}

// Runs in the page: puts scroll positions and the page's exact inline styles back.
function snapRestore() {
  const state = window.__chSnap;
  if (!state) return;
  // Move back first, while smooth scrolling is still paused, so the jump is immediate.
  if (state.el) {
    state.el.scrollTop = state.top;
    state.el.scrollLeft = state.left;
  }
  window.scrollTo({ left: state.x, top: state.y, behavior: "instant" });
  for (const [el, properties] of state.saved)
    for (const [name, value, priority] of properties) {
      if (value) el.style.setProperty(name, value, priority);
      else el.style.removeProperty(name);
    }
  delete window.__chSnap;
}

captureFullBtn.addEventListener("click", async () => {
  captureFullBtn.disabled = true;
  previewBox.hidden = true;
  capturedData = null;
  snapStatus.textContent = "Reading page dimensions…";
  let target;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw Error("Select a web page first.");
    const run = async (func, args = []) => {
      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func,
        args,
      });
      return result;
    };
    target = { tabId: tab.id };
    const m = await run(snapPrepare);
    const { region } = m;
    const height = Math.min(m.total, 12000);
    let canvas = document.createElement("canvas");
    let covered = 0,
      ctx,
      scale;
    for (let i = 0; covered < height; i++) {
      snapStatus.textContent = "Capturing section " + (i + 1) + "…";
      await run(snapScroll, [covered]);
      await new Promise((r) => setTimeout(r, i ? 600 : 180));
      // Read after settling, not before: page handlers can still move it.
      let y = await run(snapPosition);
      if (y > covered + 1) {
        await run(snapScroll, [covered]);
        y = await run(snapPosition);
      }
      // No new pixels are reachable: keep what was captured instead of failing.
      if (y + region.h <= covered + 0.5) break;
      const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (active?.id !== tab.id) throw Error("The active tab changed.");
      const img = new Image();
      img.src = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
      await img.decode();
      const kx = img.width / m.vw,
        ky = img.height / m.vh;
      if (!ctx) {
        scale = Math.min(kx, 16000 / height, Math.sqrt(32000000 / (region.w * height)));
        canvas.width = Math.round(region.w * scale);
        canvas.height = Math.round(height * scale);
        ctx = canvas.getContext("2d");
        if (!ctx) throw Error("Cannot create a canvas.");
      }
      // Use where the page really is, so small offsets never misplace a section.
      const start = Math.max(covered, y),
        end = Math.min(y + region.h, height);
      ctx.drawImage(
        img,
        region.x * kx,
        (region.y + start - y) * ky,
        region.w * kx,
        (end - start) * ky,
        0,
        Math.round(start * scale),
        canvas.width,
        Math.round(end * scale) - Math.round(start * scale),
      );
      covered = end;
    }
    if (!ctx) throw Error("Unable to capture this page.");
    const stopped = covered < height - 0.5;
    if (stopped) {
      const cropped = document.createElement("canvas");
      cropped.width = canvas.width;
      cropped.height = Math.max(1, Math.round(covered * scale));
      cropped.getContext("2d").drawImage(canvas, 0, 0);
      canvas = cropped;
    }
    const blob = await new Promise((resolve) => canvas.toBlob(resolve));
    if (!blob) throw Error("Capture too large.");
    if (previewImg.src.startsWith("blob:")) URL.revokeObjectURL(previewImg.src);
    previewImg.src = downloadPng.href = URL.createObjectURL(blob);
    capturedData = canvas.toDataURL("image/png");
    previewBox.hidden = false;
    const notes = [];
    if (m.mode === "panel") notes.push("Scrolling panel captured");
    if (m.locked) notes.push("Page cannot scroll, visible area captured");
    if (stopped) notes.push("Stopped where the page stopped scrolling");
    if (height < m.total) notes.push("First 12,000 CSS pixels only");
    notes.push(canvas.width + " × " + canvas.height + " px");
    snapStatus.textContent = notes.join(" · ");
  } catch (e) {
    snapStatus.textContent = e.message || "Unable to capture this page.";
  } finally {
    if (target) await chrome.scripting.executeScript({ target, func: snapRestore }).catch(() => {});
    captureFullBtn.disabled = false;
  }
});

scanTablesBtn.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  try {
    const [{ result = [] } = {}] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const esc = (text) => {
          const s = /^[\s]*[=+@-]/.test(text) ? "'" + text : text;
          return `"${String(s).replace(/\s+/g, " ").trim().replace(/"/g, '""')}"`;
        };
        return Array.from(document.querySelectorAll("table"))
          .slice(0, 12)
          .map((tbl, idx) => {
            const rows = Array.from(tbl.querySelectorAll("tr")).map((tr) =>
              Array.from(tr.querySelectorAll("th,td"))
                .map((c) => esc(c.textContent || ""))
                .join(","),
            );
            return {
              label: `Table #${idx + 1} (${rows.length} rows)`,
              csv: rows.join("\n"),
            };
          })
          .filter((t) => t.csv.length > 0);
      },
    });
    tableList.innerHTML = "";
    if (!result.length) {
      tableList.textContent = "No HTML <table> elements found on this page.";
      return;
    }
    for (const t of result) {
      const row = document.createElement("div");
      row.className = "tbl-row";
      const span = document.createElement("span");
      span.textContent = t.label;
      const btns = document.createElement("div");
      btns.className = "row";
      const copyBtn = document.createElement("button");
      copyBtn.className = "btn sm";
      copyBtn.textContent = "Copy CSV";
      copyBtn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(t.csv);
        flashCopied(copyBtn, "Copy CSV");
      });
      const dlBtn = document.createElement("button");
      dlBtn.className = "btn sm";
      dlBtn.textContent = ".CSV";
      dlBtn.addEventListener("click", () => {
        const url = URL.createObjectURL(new Blob([t.csv], { type: "text/csv" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = "table-export.csv";
        a.click();
        URL.revokeObjectURL(url);
      });
      btns.append(
        copyBtn,
        dlBtn,
        toolChooser(
          "csv",
          t.csv,
          [
            ["CSV Viewer & Editor", "/tools/converters/csv-viewer-editor"],
            ["XLSX Studio", "/tools/pdf/xlsx-studio"],
            ["CSV to JSON", "/tools/converters/csv-to-json"],
            ["CSV to Markdown", "/tools/converters/csv-to-markdown-table"],
            ["CSV to SQL", "/tools/converters/csv-to-sql-insert"],
          ],
          (message) => {
            snapStatus.textContent = message;
          },
        ),
      );
      row.append(span, btns);
      tableList.appendChild(row);
    }
  } catch {
    tableList.textContent = "Cannot read tables on this page.";
  }
});

document.getElementById("openImageEditor").addEventListener("click", async () => {
  if (!capturedData) {
    snapStatus.textContent = "Capture a screenshot first.";
    return;
  }
  try {
    await sendToTool("png", capturedData, "/tools/images/image-editor");
  } catch (error) {
    snapStatus.textContent = error.message;
  }
});
