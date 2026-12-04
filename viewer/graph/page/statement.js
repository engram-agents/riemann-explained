/* THE STATEMENT CARD's pieces (spec H, amendments 1 and 2). A pure builder: buildStatement(...) -> { lead, tail }, two arrays of nodes that app.js hands to
   the sheet (sheet.js showCard puts `lead` between the status line and the repository's note, `tail` after the note). In the card's order:

     (PAGE B, with the maths-first words on and a `math` on the step: lead = div.decl-math (our statement through the note renderer); tail = [the reading block], the here-uses list, the prompt; and `layer` =
      the pieces below that are the Lean side (name, heading, no-note lines, the Lean statement unhidden, the other-files uses), which the sheet puts after the note inside one div.lean-layer)
     lead  p.decl-name            the full Lean name in <code>
           div.decl-heading       only when the step has a heading: p.decl-heading-label, then the heading through renderNote (the maths face when on)
           p.note-label, p.decl-no-note    only when the step has NO note (the label, then decl_no_note); with a note the sheet draws label, source and note
     [the sheet draws the doc-string here, as it draws a file's note, with the label swapped to spine_content_label]
     tail  div.decl-lean          button.sheet-tool (aria-expanded) + div.decl-lean-body (hidden): pre.decl-lean-code > code (the statement as ONE text node),
                                  and, only when `variables` is true, p.decl-lean-note
           div.decl-reading             only when the step has a reading (decl.reading): button.sheet-tool (aria-expanded) + div.decl-reading-body (hidden): p.decl-reading-about, div.decl-reading-text (renderNote), p.decl-reading-byline
           div.decl-uses.decl-uses-here, div.decl-uses.decl-uses-elsewhere    a heading line with {n} (text) and, only when the list is not empty, a ul:
                                  here: li > a[href '#id'] (the title as the page knows it, else the bare id); elsewhere: li > code(name), in an a[href '#step'] with a step
           div.decl-prompt      [p.decl-reading-none, only when the optional string decl_reading_none is present,] button.sheet-tool (copy), p[role=status] (empty until a copy succeeds), pre.decl-prompt-text (hidden; shown with its text
                                  SELECTED when the clipboard is missing or refuses), and, always last, p.decl-prompt-note

   Everything the data gives (name, text, prompt, heading, titles) enters as a text node through el() and renderNote; nothing is parsed, nothing is filled into
   the prompt, and every listener carries the page's abort signal. The two buttons live inside the card body, never in the sheet's tools row (amendment 2). */
import { hashFor, titleChildren } from "./dom.js";
import { renderNote, typesetChildren } from "./note.js";
import { mathsWordsOn } from "./data.js";

/* One line as inline children, as renderNote draws it: code spans as code, or set as maths with `typeset` (page B: the rests_on list and the Sources, which sit beside text drawn that way). */
const inlineNote = (text, el, typeset) => (typeset ? typesetChildren(text, el) : titleChildren(text, el));

const fill = (template, n) => String(template).replace("{n}", () => String(n));

/* PAGE B, the reading's "What it rests on" section (Ariadne 40822). The reading's text holds the section the builder derives `rests_on` from: a heading line `## ` + the heading word (compared as the
   builder does, after cutting trailing spaces) and bullets `- ...` up to the next heading line or the end. splitRestsSection(text, heading) -> { before, after } (the text above the heading line and
   from the next heading line on, each possibly empty) when the section is found AND holds nothing but bullets and blank lines; otherwise null, and the page draws the text whole with the list after it, so
   a future builder change can never make the page drop prose. The page names no heading word: the caller passes strings.reading_rests_on_heading. */
const ANY_HEADING = /^#{1,6}\s/;
export function splitRestsSection(text, heading) {
  const lines = String(text).split(/\r?\n/);      // the renderer takes CRLF too: so does the splitter (the builder refuses a carriage return, this is a net)
  const at = lines.findIndex((l) => l.replace(/ +$/, "") === "## " + heading);
  if (at < 0) return null;
  let end = at + 1;
  while (end < lines.length && !ANY_HEADING.test(lines[end])) {
    if (lines[end].trim() !== "" && !lines[end].startsWith("- ")) return null;
    end++;
  }
  return { before: lines.slice(0, at).join("\n"), after: lines.slice(end).join("\n") };
}

/* The structured rests_on list: one li per entry: the human name (`words`), a link to its card when the entry has a `step`, then ": " and what it gives (code spans set as code); an on-map entry's Lean name
   is a span in the Lean layer. Sources: ONE Lean-layer block: a result = its words, the Lean name and `path:line`; a quote = `path:from-to` (`path:from` for one line); unopened = its text. No word of ours. */
function restsList(restsOn, el, typeset) {
  return el("ul", { class: "decl-reading-rests" }, restsOn.map((e) => {
    const kids = [typeof e.step === "string" ? el("a", { href: hashFor(e.step) }, [e.words]) : e.words, ": ", ...inlineNote(e.gives, el, typeset)];      // the same inline path as the text around it: the maths face when it is on
    if (typeof e.name === "string") kids.push(el("span", { class: "lean-layer" }, [" ", el("code", {}, [e.name])]));
    return el("li", {}, kids);
  }));
}
/* The citation list at the foot: its heading is the toggle, collapsed by default (aria-expanded false, the list hidden); a click opens and closes it. */
function restsFoot(restsOn, heading, el, typeset, signal) {
  const toggle = el("button", { type: "button", class: "decl-reading-rests-toggle", "aria-expanded": "false" }, [heading]);
  const list = restsList(restsOn, el, typeset);
  list.hidden = true;
  toggle.addEventListener("click", () => {
    const show = list.hidden;
    list.hidden = !show;
    toggle.setAttribute("aria-expanded", show ? "true" : "false");
  }, { signal });
  return el("div", { class: "decl-reading-rests-foot" }, [toggle, list]);
}
function sourcesBlock(sources, heading, el, typeset) {
  const row = (e) => {
    if (e.kind === "result") return [e.words, " ", el("code", {}, [e.lean]), " ", el("code", {}, [e.path + ":" + e.line])];
    if (e.kind === "quote") return [el("code", {}, [e.path + ":" + (e.from === e.to ? e.from : e.from + "-" + e.to)])];
    return inlineNote(e.text, el, typeset);
  };
  return el("div", { class: "lean-layer decl-reading-sources" }, [el("p", { class: "decl-reading-sources-heading" }, [heading]), el("ul", {}, sources.map((e) => el("li", {}, row(e))))]);
}

/* The byline of a reading: the template (readings_byline) with {by}, {second_read_by} and {date} filled from the reading, every piece a TEXT node (a function-free split, so
   no pattern in a name or a template is ever interpreted). A placeholder that is not one of the three stays as written. */
export function bylineParts(template, reading) {
  const vals = { "{by}": reading.by, "{second_read_by}": reading.secondReadBy, "{date}": reading.date };
  return String(template).split(/(\{by\}|\{second_read_by\}|\{date\})/).map((p) => (Object.prototype.hasOwnProperty.call(vals, p) ? vals[p] : p)).filter((p) => p !== "");
}

/* The maths-face words of a STATEMENT card's doc-string: the same four words, but the label is spine_content_label in the maths view as in the exact one
   (design note section 4 item 2); note_label_typeset is never used on a statement card. null stays null (the maths face is off). */
export function docstringTypeset(strings, typesetWords) {
  return typesetWords ? { ...typesetWords, label: strings.spine_content_label } : null;
}

/* params: strings, decl (data.js step.decl), hasNote (the step has a note: the sheet draws the doc-string), titleOf(id) -> a title or undefined,
   el (dom.js), doc, signal, typeset (the maths face is on). */
export function buildStatement({ strings, decl, hasNote, titleOf, el, doc, signal, typeset }) {
  const win = doc.defaultView;
  const text = (s) => doc.createTextNode(String(s));
  /* PAGE B: with the maths-first words on and a `math` on the step, the card leads with OUR statement and everything of the Lean side (the name, the repository's heading and note, the
     Lean statement, the other-files uses and the library line) goes into the `layer` that the one control shows (lean.js); a statement with no `math` keeps today's card. */
  const mathsFirst = mathsWordsOn(strings) && !!decl.math;
  const nameP = el("p", { class: "decl-name" }, [el("code", {}, [decl.name])]);
  const lead = [nameP];
  const headingEls = [], noNoteEls = [];
  if (typeof decl.heading === "string") {
    const body = el("div", { class: "decl-heading-body" }, []);
    body.appendChild(renderNote(decl.heading, el, !!typeset));
    const h = el("div", { class: "decl-heading" }, [el("p", { class: "decl-heading-label" }, [strings.decl_heading_label]), body]);
    lead.push(h);
    headingEls.push(h);
  }
  if (!hasNote) { noNoteEls.push(el("p", { class: "note-label" }, [strings.spine_content_label]), el("p", { class: "decl-no-note" }, [strings.decl_no_note])); lead.push(...noNoteEls); }

  // 4. the Lean statement behind a button
  const leanBtn = el("button", { type: "button", class: "sheet-tool", "aria-expanded": "false" }, [strings.decl_show_lean]);
  const leanKids = [el("pre", { class: "decl-lean-code" }, [el("code", {}, [decl.text])])];
  if (decl.variables) leanKids.push(el("p", { class: "decl-lean-note" }, [strings.decl_lean_note]));
  const leanBody = el("div", { class: "decl-lean-body" }, leanKids);
  leanBody.hidden = !mathsFirst;      // maths-first: the body is not behind a button of its own, the one control shows the layer it sits in
  leanBtn.addEventListener("click", () => {
    const show = leanBody.hidden;
    leanBody.hidden = !show;
    leanBtn.setAttribute("aria-expanded", show ? "true" : "false");
    leanBtn.replaceChildren(text(show ? strings.decl_hide_lean : strings.decl_show_lean));
  }, { signal });
  const lean = el("div", { class: "decl-lean" }, mathsFirst ? [leanBody] : [leanBtn, leanBody]);

  // 5. uses: a heading line with the count, and a list only when there is something to list
  const usesHere = el("div", { class: "decl-uses decl-uses-here" }, [el("p", { class: "decl-uses-line" }, [fill(strings.decl_uses_here, decl.usesHere.length)])]);
  if (decl.usesHere.length > 0) {
    usesHere.appendChild(el("ul", {}, decl.usesHere.map((id) => {
      const t = titleOf(id);
      return el("li", {}, [el("a", { href: hashFor(id) }, typeof t === "string" && t !== "" ? titleChildren(t, el) : [id])]);
    })));
  }
  const usesElse = el("div", { class: "decl-uses decl-uses-elsewhere" }, [el("p", { class: "decl-uses-line" }, [fill(strings.decl_uses_elsewhere, decl.usesElsewhere.length)])]);
  if (decl.usesElsewhere.length > 0) {
    usesElse.appendChild(el("ul", {}, decl.usesElsewhere.map((u) => {
      const name = el("code", {}, [u.name]);
      return el("li", {}, [typeof u.step === "string" ? el("a", { href: hashFor(u.step) }, [name]) : name]);
    })));
  }

  /* Library names are left out of uses_elsewhere, so a "0" there can be false: ONE line under the list says how many were left out, only when the count is above 0 and the
     optional pair of words is present (the one-word for a count of 1, else the many-word with {n} filled as text). */
  if (decl.usesLibraryCount > 0 && typeof strings.decl_uses_library_one === "string" && typeof strings.decl_uses_library_many === "string")
    usesElse.appendChild(el("p", { class: "decl-uses-library" }, [decl.usesLibraryCount === 1 ? strings.decl_uses_library_one : fill(strings.decl_uses_library_many, decl.usesLibraryCount)]));

  // 6. the prompt for the reader's own assistant: copy, or show it selected when the clipboard cannot
  const copyBtn = el("button", { type: "button", class: "sheet-tool" }, [strings.decl_prompt_button]);
  const status = el("p", { class: "decl-prompt-status", role: "status" }, []);
  const fallback = el("pre", { class: "decl-prompt-text" }, [decl.prompt]);
  fallback.hidden = true;
  const copied = text(strings.decl_prompt_copied);
  let copiedShown = false;
  copyBtn.addEventListener("click", async () => {
    let ok = false;
    try { await win.navigator.clipboard.writeText(decl.prompt); ok = true; } catch (e) { ok = false; }
    if (ok) {
      if (!copiedShown) { status.appendChild(copied); copiedShown = true; }
      return;
    }
    if (copiedShown) { status.removeChild(copied); copiedShown = false; }
    fallback.hidden = false;
    try { win.getSelection().selectAllChildren(fallback); } catch (e) { /* the reader selects by hand */ }
  }, { signal });
  /* On a card WITHOUT a reading, decl_reading_none is ONE line directly above the button (optional word); on a card WITH one it is not shown at all. */
  const none = !decl.reading && typeof strings.decl_reading_none === "string" && strings.decl_reading_none !== "" ? [el("p", { class: "decl-reading-none" }, [strings.decl_reading_none])] : [];
  const prompt = el("div", { class: "decl-prompt" }, [...none, copyBtn, status, fallback, el("p", { class: "decl-prompt-note" }, [strings.decl_prompt_note])]);

  // 5b. an AI agent's reading (optional): behind its own button, CLOSED whenever the card opens, between the Lean statement and the uses lists. Inside: the label (ours, not the
  // repository's), the reading through the note renderer (its `##` lines are its four headings), the byline last. Nothing of it is parsed; every piece is a text node.
  const parts = [lean];
  if (decl.reading) {
    const r = decl.reading;
    const btn = el("button", { type: "button", class: "sheet-tool sheet-tool-main", "aria-expanded": "false" }, [strings.decl_reading_show]);   // the filled main style: a card that has a reading says so (Lei, 11-27)
    const text = el("div", { class: "decl-reading-text" }, []);
    const drawText = (t) => { if (t.trim() !== "") text.appendChild(renderNote(t, el, !!typeset)); };
    /* Maths-first (words on, a reading that carries `rests_on` and `sources`): the structured list takes the place of the text's own "What it rests on" bullets, and the Sources are one Lean-layer block. */
    const rich = mathsWordsOn(strings) && Array.isArray(r.restsOn) && Array.isArray(r.sources);
    const split = rich && r.restsOn.length > 0 ? splitRestsSection(r.text, strings.reading_rests_on_heading) : null;
    if (split) {
      drawText(split.before);      // the text's own section is taken out; the list stands at the foot (Ariadne's ruling on 162)
      drawText(split.after);
    } else drawText(r.text);      // the section was not found whole: the text is drawn as it is, no prose is dropped, and the list still stands at the foot
    const bodyKids = [el("p", { class: "decl-reading-about" }, [strings.decl_reading_about]), text];
    if (rich && r.sources.length > 0) bodyKids.push(sourcesBlock(r.sources, strings.reading_sources_heading, el, !!typeset));
    if (rich && r.restsOn.length > 0) bodyKids.push(restsFoot(r.restsOn, strings.reading_rests_on_heading, el, !!typeset, signal));
    bodyKids.push(el("p", { class: "decl-reading-byline" }, bylineParts(strings.readings_byline, r)));
    const body = el("div", { class: "decl-reading-body" }, bodyKids);
    body.hidden = true;
    btn.addEventListener("click", () => {
      const show = body.hidden;
      body.hidden = !show;
      btn.setAttribute("aria-expanded", show ? "true" : "false");
      btn.replaceChildren(doc.createTextNode(show ? strings.decl_reading_hide : strings.decl_reading_show));
    }, { signal });
    parts.push(el("div", { class: "decl-reading" }, [btn, body]));
  }

  if (mathsFirst) {
    const math = el("div", { class: "decl-math" }, []);
    math.appendChild(renderNote(decl.math.text, el, !!typeset));
    return { lead: [math], tail: [...parts.slice(1), usesHere, prompt], layer: [...noNoteEls, lean, nameP, ...headingEls, usesElse] };      // the layer's order (Ariadne 40695 2a): the repository's comment (the sheet draws it first), the Lean statement, the name, the heading, the other-files uses
  }
  return { lead, tail: [...parts, usesHere, usesElse, prompt] };
}
