// "Glitching [ N ] [−] [+]" control on the sheet of a glitching item.
// Foundry globals are only touched inside the hook handlers.

const CONTROL_CLASS = "glitching-value-control";

/** Value typed into the control: an integer, or null for "no change" (blank, not a number). */
export function parseGlitchInput(text) {
  const s = String(text ?? "").trim();
  if (!/^-?\d+$/.test(s)) return null;
  return Number.parseInt(s, 10);
}

/** Register the sheet hooks. Both AppV1 (renderItemSheet) and AppV2 (renderDocumentSheetV2) sheets. */
export function registerSheetControl({ getGlitch, setGlitch, adjustGlitch }) {
  const onRender = (app, html) => {
    const item = app?.document ?? app?.object;
    if (!(item instanceof Item)) return;
    const root = html?.[0] ?? html ?? app.element?.[0] ?? app.element;
    if (!root?.querySelector) return;
    try {
      injectControl(app, item, root, { getGlitch, setGlitch, adjustGlitch });
    } catch (err) {
      console.error("sf2e-glitching-items | couldn't add the glitching control", err);
    }
  };
  Hooks.on("renderItemSheet", onRender);
  Hooks.on("renderDocumentSheetV2", onRender);
}

function injectControl(app, item, root, { getGlitch, setGlitch, adjustGlitch }) {
  root.querySelectorAll(`.${CONTROL_CLASS}`).forEach((el) => el.remove());
  const n = getGlitch(item);
  if (!n) return;

  const editable = item.isOwner && app.isEditable !== false;
  const sidebar = findSidebar(root);
  const control = buildControl(n, !!sidebar);
  const input = control.querySelector("[data-glitch-value]");
  const dec = control.querySelector("[data-glitch-dec]");
  const inc = control.querySelector("[data-glitch-inc]");
  for (const el of [input, dec, inc]) el.disabled = !editable;

  const run = (fn) => (event) => {
    event.preventDefault();
    event.stopPropagation();
    Promise.resolve(fn()).catch((err) => console.error("sf2e-glitching-items | couldn't change the glitching value", err));
  };
  dec.addEventListener("click", run(() => adjustGlitch(item, -1)));
  inc.addEventListener("click", run(() => adjustGlitch(item, 1)));
  const commit = () => {
    const value = parseGlitchInput(input.value);
    if (value === null) { input.value = String(getGlitch(item)); return; }
    if (value !== getGlitch(item)) return setGlitch(item, value);
  };
  // Keep the sheet's own form handling (submit on change / Enter) away from this input.
  input.addEventListener("change", run(commit));
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    run(commit)(event);
  });

  if (sidebar) sidebar.append(control);
  else placeControl(root, control);
}

/** The physical item sidebar (Quantity, Usage, Bulk, Size, Price): shown on every tab. */
function findSidebar(root) {
  return root.querySelector(".sidebar .inventory-details") ?? root.querySelector(".inventory-details");
}

/**
 * In the sidebar: a row like the others ("Glitching" on the left, [ N ] [−] [+] on the right).
 * Elsewhere: a compact standalone row. Neither wraps.
 */
function buildControl(n, inSidebar) {
  const box = "flex:0 0 auto;box-sizing:border-box;height:1.9em;margin:0;";
  const fields = `
    <input type="number" min="0" step="1" value="${n}" style="${box}width:3.5em;min-width:0;text-align:center" data-glitch-value>
    <button type="button" data-glitch-dec title="Lower the glitching value" style="${box}width:1.9em;min-width:0;padding:0;line-height:1">−</button>
    <button type="button" data-glitch-inc title="Raise the glitching value" style="${box}width:1.9em;min-width:0;padding:0;line-height:1">+</button>`;
  const control = document.createElement("div");
  if (inSidebar) {
    control.className = `form-group ${CONTROL_CLASS}`;
    control.innerHTML = `
      <label>Glitching</label>
      <div class="form-fields" style="display:flex;flex-wrap:nowrap;justify-content:flex-end;align-items:center;gap:4px">${fields}</div>`;
  } else {
    // Not a .form-group: outside the sidebar, system form styles can wrap and stretch it.
    control.className = CONTROL_CLASS;
    control.style.cssText =
      "display:flex;flex-wrap:nowrap;align-items:center;gap:4px;width:max-content;max-width:100%;white-space:nowrap;margin:4px 0;";
    control.innerHTML = `<label style="flex:0 0 auto;margin:0">Glitching</label>${fields}`;
  }
  return control;
}

/** Fallback (no sidebar): after the item's traits field when the sheet has one, otherwise at the top of the sheet. */
function placeControl(root, control) {
  const traits = root.querySelector('[name="system.traits.value"]');
  const group = traits?.closest(".form-group") ?? traits?.parentElement;
  if (group) return group.after(control);
  const body = root.querySelector(".sheet-body, .window-content form, form, .window-content") ?? root;
  body.prepend(control);
}
