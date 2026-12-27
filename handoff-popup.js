async function sendToTool(kind, data, path) {
  const response = await chrome.runtime.sendMessage({ type: "ch-stage", kind, data, path });
  if (!response?.ok)
    throw Error(response?.error || "Unable to open the tool. Download the file instead.");
}
function toolChooser(kind, data, choices, onError) {
  const select = document.createElement("select");
  select.setAttribute("aria-label", "Open in tool");
  const placeholder = new Option("Open in tool…", "");
  select.append(placeholder);
  for (const [label, path] of choices) select.append(new Option(label, path));
  select.addEventListener("change", async () => {
    if (!select.value) return;
    select.disabled = true;
    try {
      await sendToTool(kind, data, select.value);
    } catch (error) {
      onError(error.message);
    } finally {
      select.value = "";
      select.disabled = false;
    }
  });
  return select;
}
