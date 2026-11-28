/* THE ONE CONTROL (page B, Ariadne 40695 section 4; settled 40713): a button in the header row, after the About link, that shows or hides the Lean side of the whole map at once.
   It exists only when the strings hold the maths-first words (the caller checks), so a map without them has no button. The Lean side is every element carrying the class `lean-layer`;
   the control sets the class `lean-shown` on the page's root element and graph.css hides `.lean-layer` unless it is set (the layer stays in the document: a #step link, find-in-page
   with the control on and the copy-prompt button are unchanged). Two labels, swapped (lean_sources_show / lean_sources_hide), and NO aria-pressed: the label already says the state.
   Default hidden. The state is remembered for this viewer only, in browser storage: every read and write is in a try/catch, and anything but the exact stored value "1" is hidden. */
import { el } from "./dom.js";

export const LEAN_STORE_KEY = "riemann-lean-sources";
export const LEAN_SHOWN_CLASS = "lean-shown";

function readStored(win) {
  try { return win.localStorage.getItem(LEAN_STORE_KEY) === "1"; } catch (e) { return false; }
}
function writeStored(win, shown) {
  try { win.localStorage.setItem(LEAN_STORE_KEY, shown ? "1" : "0"); } catch (e) { /* no storage: the choice lasts until the page closes */ }
}

/* params: doc, strings (lean_sources_show, lean_sources_hide), anchor (the About button: the new button goes right after it), signal. Returns { button, shown(), dispose() }. */
export function createLeanControl({ doc, strings, anchor, signal }) {
  const win = doc.defaultView;
  const root = doc.documentElement;
  let shown = readStored(win);
  const button = el("button", { type: "button", class: "linkbtn lean-toggle" }, [])      // no id: dom.js allows none;
  const draw = () => {
    root.classList.toggle(LEAN_SHOWN_CLASS, shown);
    button.replaceChildren(doc.createTextNode(shown ? strings.lean_sources_hide : strings.lean_sources_show));
  };
  anchor.parentNode.insertBefore(button, anchor.nextSibling);      // inserted first: if this throws, nothing has been set on the root yet
  draw();
  button.addEventListener("click", () => { shown = !shown; draw(); writeStored(win, shown); }, { signal });
  return {
    button,
    shown: () => shown,
    dispose() { root.classList.remove(LEAN_SHOWN_CLASS); if (button.parentNode) button.parentNode.removeChild(button); },
  };
}
