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
  const control = document.createElement("div");
  control.className = `form-group ${CONTROL_CLASS}`;
  control.style.cssText = "display:flex;align-items:center;gap:4px;";
  control.innerHTML = `
    <label style="flex:0 0 auto">Glitching</label>
    <input type="number" min="0" step="1" value="${n}" style="width:4em;flex:0 0 auto" data-glitch-value>
    <button type="button" data-glitch-dec title="Lower the glitching value" style="flex:0 0 2em">−</button>
    <button type="button" data-glitch-inc title="Raise the glitching value" style="flex:0 0 2em">+</button>`;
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

  placeControl(root, control);
}

/** After the item's traits field when the sheet has one, otherwise at the top of the sheet. */
function placeControl(root, control) {
  const traits = root.querySelector('[name="system.traits.value"]');
  const group = traits?.closest(".form-group") ?? traits?.parentElement;
  if (group) return group.after(control);
  const body = root.querySelector(".sheet-body, .window-content form, form, .window-content") ?? root;
  body.prepend(control);
}
