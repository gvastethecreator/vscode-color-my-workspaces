import { applyHslContrast, contrastForeground, hexToHsl, hslToHex, normalizeHex } from "./color.ts";
import { chromeTones, type PanelState } from "./panelState.ts";
import { SUPPORT_URL, type PanelMessage } from "./panelMessages.ts";
import "./panel.css";

declare function acquireVsCodeApi(): { postMessage(message: PanelMessage): void };

const vscode = acquireVsCodeApi();
const main = document.querySelector("main")!;
const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const bars = document.querySelectorAll<HTMLButtonElement>("[data-flag]");
const chips = document.querySelectorAll<HTMLButtonElement>("[data-color]");
const hex = element<HTMLInputElement>("hex");
const field = element("field");
const canvas = document.querySelector("canvas")!;
const dot = element("dot");
const home = element("home");
const saturation = element<HTMLInputElement>("saturation");
const contrast = element<HTMLInputElement>("contrast");
const label = element<HTMLInputElement>("label");
const showLabel = element("showLabel");
const pickIcon = element("pickIcon");
const iconMenu = element("iconMenu");
const options = [...iconMenu.querySelectorAll("button")];
const target = element<HTMLSelectElement>("statusBarClick");

let state: PanelState;
let color: string;
let hsl: { h: number; s: number; l: number };
let fieldKey = "";
let timer: number | undefined;
let pending: string | undefined;
let noticeTimer: number | undefined;

function renderBars(painted: boolean): void {
  const tones = color === state.color ? state.tones : chromeTones(color, state.stepped);
  for (const chip of chips) chip.ariaPressed = String(painted && chip.dataset.color === color);
  for (const button of bars) {
    const key = button.dataset.flag as keyof PanelState["flags"];
    const enabled = state.hasWorkspace && state.flags[key];
    button.ariaPressed = String(enabled);
    const surface = key === "titleBar" || key === "statusBar" ? button.parentElement! : button;
    const paint = painted && enabled && !state.highContrast;
    surface.style.setProperty("--bar", paint ? tones[key] : "var(--vscode-editorWidget-background)");
    surface.style.setProperty("--ink", paint ? contrastForeground(tones[key]) : "var(--muted)");
  }
}

function applyState(next: PanelState, folder: string | undefined): void {
  const cleared = state?.applied && !next.applied && next.hasWorkspace;
  state = next;
  main.hidden = false;
  const available = state.hasWorkspace;
  for (const block of main.querySelectorAll<HTMLElement>("section, footer")) block.inert = !available;
  element("project").textContent = state.projectName;
  element("statusLine").textContent = !available
    ? "Open a folder to paint this window."
    : state.highContrast
      ? "High Contrast is on, so VS Code keeps its own colors. Your color is saved for later."
      : !state.applied
        ? "Not painted. Pick a color to paint this window."
        : state.color === folder
          ? "Painted with its folder color. It is always the same for this folder."
          : "Painted with your color. It is saved in this workspace.";
  if (state.applied || !available) element("notice").hidden = true;
  if (cleared) {
    element("notice").hidden = false;
    window.clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(() => { element("notice").hidden = true; }, 3000);
  }
  element("conflictNotice").hidden = !available || !state.conflictCount;
  element("conflictText").textContent = `Something else changed ${state.conflictCount} of these colors.`;
  element<HTMLButtonElement>("reset").disabled = !state.applied;
  element("autoApply").ariaChecked = String(available && state.autoApply);
  element("stepped").ariaChecked = String(available && state.stepped);
  const classic = element("separateBars");
  classic.ariaChecked = String(available && !state.modernUi);
  classic.title = state.chromeNote.replace("Disable experimental Modern UI", "Use the classic bars");
  target.value = state.statusBarClick;

  if (document.activeElement !== label) label.value = available ? state.projectName : "";
  label.placeholder = state.derivedName;
  label.disabled = !available || !state.showStatusBarLabel;
  showLabel.ariaPressed = String(available && state.showStatusBarLabel);
  showLabel.title = state.showStatusBarLabel ? "Hide the name" : "Show the name";
  const icon = options.find((option) => option.dataset.icon === state.statusIcon) ?? options[1];
  pickIcon.replaceChildren(icon.firstElementChild!.cloneNode(true));
  pickIcon.classList.toggle("off", !state.showStatusBarIcon);
  pickIcon.ariaLabel = `Choose the icon. ${state.showStatusBarIcon ? icon.title : "No icon"}`;
  for (const option of options) {
    option.ariaSelected = String(option === (state.showStatusBarIcon ? icon : options[0]));
  }

  home.hidden = !available || !folder;
  if (folder) {
    const hue = hexToHsl(folder)!.h;
    home.style.setProperty("left", `${hue / 3.6}%`);
    home.classList.toggle("reverse", hue > 300);
    home.classList.toggle("near-end", hue > 240);
  }
  // Ignore older echoes while dragging. Keep the original HSL values on acknowledgement
  // so consecutive contrast changes always use the same starting point.
  if (!available || pending === state.color) pending = undefined;
  if (!pending && color !== state.color) {
    setBase(state.color);
    renderColor(state.applied);
  } else {
    renderBars(state.applied || !!pending);
  }
}

function setBase(value: string): void {
  color = value;
  hsl = hexToHsl(value)!;
  saturation.value = String(Math.round(hsl.s));
  contrast.value = "50";
}

function drawField(): void {
  const key = `${hsl.s}:${contrast.value}`;
  if (key === fieldKey) return;
  fieldKey = key;
  const ctx = canvas.getContext("2d")!;
  for (let y = 0; y < canvas.height; y += 3) {
    const tone = applyHslContrast(0, hsl.s, 68 - 56 * y / canvas.height, contrast.valueAsNumber);
    for (let x = 0; x < canvas.width; x += 2) {
      ctx.fillStyle = hslToHex(x, tone.s, tone.l);
      ctx.fillRect(x, y, 2, 3);
    }
  }
}

function setError(invalid: boolean): void {
  hex.ariaInvalid = String(invalid);
  element("hexError").hidden = !invalid;
}

function renderColor(painted: boolean): void {
  renderBars(painted);
  setError(false);
  hex.value = color;
  for (const slider of [saturation, contrast]) {
    slider.previousElementSibling!.textContent = slider.value;
  }
  drawField();
  dot.style.setProperty("left", `${hsl.h / 3.6}%`);
  dot.style.setProperty("top", `clamp(0px, ${(68 - hsl.l) / 56 * 100}%, 100%)`);
  dot.style.setProperty("background-color", color);
  dot.ariaValueNow = String(Math.round(hsl.h));
  dot.ariaValueText = `Hue ${Math.round(hsl.h)}, brightness ${Math.round(hsl.l)}`;
}

function sendColor(): void {
  window.clearTimeout(timer);
  timer = undefined;
  pending = color;
  vscode.postMessage({ type: "setColor", color });
}

function adjustColor(): void {
  const tone = applyHslContrast(hsl.h, hsl.s, hsl.l, contrast.valueAsNumber);
  color = hslToHex(tone.h, tone.s, tone.l);
  renderColor(true);
  pending = color;
  window.clearTimeout(timer);
  timer = window.setTimeout(sendColor, 100);
}

function move(event: PointerEvent): void {
  if (!field.hasPointerCapture(event.pointerId)) return;
  const rect = field.getBoundingClientRect();
  hsl.h = Math.max(0, Math.min(360, (event.clientX - rect.left) / rect.width * 360));
  hsl.l = Math.max(12, Math.min(68, 68 - (event.clientY - rect.top) / rect.height * 56));
  adjustColor();
}

field.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  event.preventDefault();
  dot.focus({ preventScroll: true });
  field.setPointerCapture(event.pointerId);
  move(event);
});
field.addEventListener("pointermove", move);
field.addEventListener("lostpointercapture", () => {
  if (timer !== undefined) sendColor();
});
dot.addEventListener("keydown", (event) => {
  const step = event.shiftKey ? 10 : 1;
  switch (event.key) {
    case "ArrowLeft": hsl.h = (hsl.h + 360 - step) % 360; break;
    case "ArrowRight": hsl.h = (hsl.h + step) % 360; break;
    case "ArrowUp": hsl.l = Math.min(100, hsl.l + step); break;
    case "ArrowDown": hsl.l = Math.max(0, hsl.l - step); break;
    default: return;
  }
  event.preventDefault();
  adjustColor();
});
saturation.addEventListener("input", () => {
  hsl.s = saturation.valueAsNumber;
  adjustColor();
});
contrast.addEventListener("input", adjustColor);

function choose(value: string): void {
  setBase(value);
  renderColor(true);
  sendColor();
}

for (const chip of chips) {
  const value = chip.dataset.color!;
  chip.style.setProperty("background-color", value);
  chip.style.setProperty("color", contrastForeground(value));
  chip.addEventListener("click", () => choose(value));
}
hex.addEventListener("input", () => setError(!normalizeHex(hex.value)));
hex.addEventListener("change", () => {
  const value = normalizeHex(hex.value);
  if (value) choose(value);
  else setError(true);
});
element("copyHex").addEventListener("click", () => {
  const value = normalizeHex(hex.value);
  if (value) vscode.postMessage({ type: "copyHex", color: value });
  else setError(true);
});

for (const button of bars) {
  button.addEventListener("click", () => {
    const key = button.dataset.flag as keyof PanelState["flags"];
    state.flags[key] = !state.flags[key];
    renderBars(state.applied);
    vscode.postMessage({ type: "setFlag", element: key, enabled: state.flags[key] });
  });
}
for (const input of [hex, label]) {
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") input.blur();
    if (event.key === "Escape") {
      input.value = input === hex ? color : state.projectName;
      if (input === hex) setError(false);
    }
  });
}
label.addEventListener("change", () => vscode.postMessage({ type: "setLabel", label: label.value }));
showLabel.addEventListener("click", () => {
  vscode.postMessage({ type: "setShowStatusBarLabel", enabled: !state.showStatusBarLabel });
});
target.addEventListener("change", () => {
  vscode.postMessage({ type: "setStatusBarClick", target: target.value === "full" ? "full" : "quick" });
});

function toggleIcons(open: boolean): void {
  iconMenu.hidden = !open;
  pickIcon.ariaExpanded = String(open);
  if (open) options.find((button) => button.ariaSelected === "true")?.focus();
}
pickIcon.addEventListener("click", () => toggleIcons(!!iconMenu.hidden));
for (const option of options) {
  option.addEventListener("click", () => {
    const icon = option.dataset.icon;
    vscode.postMessage(icon ? { type: "setIcon", icon } : { type: "setShowStatusBarIcon", enabled: false });
    toggleIcons(false);
    pickIcon.focus();
  });
}
iconMenu.addEventListener("keydown", (event) => {
  const index = options.indexOf(document.activeElement as HTMLButtonElement);
  const columns = getComputedStyle(iconMenu).gridTemplateColumns.split(" ").length;
  let next = index;
  switch (event.key) {
    case "ArrowRight": next++; break;
    case "ArrowLeft": next--; break;
    case "ArrowDown": next += columns; break;
    case "ArrowUp": next -= columns; break;
    case "Home": next = 0; break;
    case "End": next = options.length - 1; break;
    case "Escape": toggleIcons(false); pickIcon.focus(); break;
    default: return;
  }
  event.preventDefault();
  if (next !== index) options[(next + options.length) % options.length].focus();
});
function dismissIcons(event: Event): void {
  const node = event.target as Node;
  if (!iconMenu.hidden && !iconMenu.contains(node) && !pickIcon.contains(node)) toggleIcons(false);
}
document.addEventListener("pointerdown", dismissIcons);
document.addEventListener("focusin", dismissIcons);

for (const [id, type] of [
  ["autoApply", "setAutoApply"], ["stepped", "setStepped"], ["separateBars", "setSeparateBars"],
] as const) {
  const button = element(id);
  button.addEventListener("click", () => vscode.postMessage({ type, enabled: button.ariaChecked !== "true" }));
}
for (const type of ["applyFromFolder", "surprise", "reset", "resetSettings", "setDefaults"] as const) {
  element(type).addEventListener("click", () => {
    window.clearTimeout(timer);
    timer = undefined;
    pending = undefined;
    hex.value = color;
    setError(false);
    vscode.postMessage({ type });
  });
}
element("supportLink").addEventListener("click", (event) => {
  event.preventDefault();
  vscode.postMessage({ type: "openUrl", url: SUPPORT_URL });
});

window.addEventListener("message", (event: MessageEvent<unknown>) => {
  if (isPanelStateMessage(event.data)) {
    applyState(event.data.state, event.data.folderColor);
  }
});

function isPanelStateMessage(value: unknown): value is { type: "state"; state: PanelState; folderColor?: string } {
  if (!isRecord(value) || value.type !== "state" || !isRecord(value.state)) {
    return false;
  }
  const state = value.state;
  return (
    typeof state.projectName === "string" &&
    typeof state.derivedName === "string" &&
    typeof state.color === "string" &&
    !!normalizeHex(state.color) &&
    (value.folderColor === undefined || (typeof value.folderColor === "string" && !!normalizeHex(value.folderColor))) &&
    typeof state.stepped === "boolean" &&
    typeof state.applied === "boolean" &&
    typeof state.hasWorkspace === "boolean" &&
    typeof state.autoApply === "boolean" &&
    typeof state.highContrast === "boolean" &&
    typeof state.conflictCount === "number" &&
    typeof state.modernUi === "boolean" &&
    typeof state.chromeNote === "string" &&
    isRecord(state.flags) &&
    isRecord(state.tones) &&
    typeof state.statusPreviewText === "string" &&
    typeof state.statusForeground === "string" &&
    typeof state.chipColor === "string" &&
    typeof state.showStatusBarLabel === "boolean" &&
    typeof state.showStatusBarIcon === "boolean" &&
    typeof state.statusIcon === "string" &&
    (state.statusBarClick === "quick" || state.statusBarClick === "full")
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

vscode.postMessage({ type: "ready" });
