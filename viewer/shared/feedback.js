// Feedback links. Each link is static markup with no href; this fills the href in when the page opens.
// It reads the page address's origin and path and nothing else, and it sets only an href: nothing is kept or sent.
// Email choice (website issue 150): beside each GitHub link a second link, "(email)", opens the reader's mail program with the page
// and the form's questions filled in. Its subject holds only strings written here; what is read off the page goes in the body.
// Href length bound: 1800 characters for an email link (some mail programs cut a mailto at about 2000). It holds for real addresses: the
// longest real reading address of the built site (card c518 on /riemann-galaxy/read) gives an email link of 640 characters (638 at c1). Over the bound
// the question headings go first, all together. The anchor fields (the component, the page address, the reading) are never cut, so a page
// address longer than about 1400 characters can still make the link exceed the bound.
const FEEDBACK_BASE = "https://github.com/engram-agents/riemann-explained/issues/new";
const FEEDBACK_READING_BASE = "https://github.com/engram-agents/riemann-readings/issues/new";
const FEEDBACK_SITE = "https://engram-agents.org";
const FEEDBACK_COPY = "a downloaded copy";
// The one feedback address, for every feedback point (the sky page keeps its own copy of this line, and a cell holds the two equal).
// A cell (E9b) fails if it is ever set back to the placeholder.
const FEEDBACK_EMAIL = "sol.montaigne@engram-agent.org";
const FEEDBACK_MAIL_MAX = 1800;
// The first line of every email body (website PR 160): each email is filed by hand as a public GitHub issue, and a reader who writes from a
// card's "(email)" link never sees the line under the links that says so. A fixed string; the sky page's builder starts its body the same way.
const FEEDBACK_MAIL_NOTICE = "What you write is posted as a public issue on GitHub, without your name or email address. Please do not include personal details.";

const FEEDBACK_PLACE = { home: "Home", read: "A reading", sky: "The sky (the map of stars)" };
const FEEDBACK_KIND_WORD = { broken: "problem", wish: "wish", reading: "reading" };
// The form's questions (the labels of the issue forms), as headed blank lines in the body.
const FEEDBACK_HEADINGS = {
  broken: ["What you did, and what happened", "Browser and device (optional)"],
  wish: ["What would help, and why"],
  reading: ["Which step (optional)", "What is the matter (It is wrong, It is unclear, A step is missing, or Something else)", "What it says, and what you think is right"],
};

function feedbackAddress(here) {
  const origin = here.origin, path = here.pathname;
  return (origin === FEEDBACK_SITE && typeof path === "string" && path.startsWith("/")) ? origin + path : FEEDBACK_COPY;
}

// The one check of a card id, for the GitHub link and the email link alike.
function feedbackCidOk(cid) { return typeof cid === "string" && /^c[0-9]+$/.test(cid); }

function feedbackHref(kind, page, here, cid) {
  const address = feedbackAddress(here);
  const url = new URL(kind === "reading" ? FEEDBACK_READING_BASE : FEEDBACK_BASE);
  const set = (k, v) => url.searchParams.set(k, v);
  if (kind === "broken") {
    set("template", "1-broken.yml");
    set("component", FEEDBACK_PLACE[page] || "A reading");
    set("address", address);
  } else if (kind === "wish") {
    set("template", "4-wish.yml");
    set("component", FEEDBACK_PLACE[page] || "A reading");
  } else {
    set("template", "2-reading.yml");
    if (feedbackCidOk(cid)) set("reading", address + "#" + cid);
  }
  return url.toString().replace(/\+/g, "%20");
}

// Each value is percent-encoded with encodeURIComponent (a space is %20, never +); the characters it leaves bare that a mail program
// or a URL parser could read as markup are escaped too.
const feedbackEnc = (v) => encodeURIComponent(v).replace(/[!'()*]/g, (ch) => "%" + ch.charCodeAt(0).toString(16).toUpperCase());

function feedbackMailto(kind, page, here, cid) {
  const component = FEEDBACK_PLACE[page] || "A reading";
  const subject = FEEDBACK_SITE.replace(/^https:\/\//, "") + " feedback: " + FEEDBACK_KIND_WORD[kind] + " (" + component + ")";
  const anchors = [];
  if (kind === "broken") anchors.push("Where: " + component, "The page address: " + feedbackAddress(here));
  else if (kind === "wish") anchors.push("Where: " + component);
  else if (feedbackCidOk(cid)) anchors.push("Which reading: " + feedbackAddress(here) + "#" + cid);
  const href = (headings) => {
    const lines = [FEEDBACK_MAIL_NOTICE, "", ...anchors];
    if (anchors.length && headings.length) lines.push("");
    for (const h of headings) lines.push(h, "");
    return "mailto:" + FEEDBACK_EMAIL + "?subject=" + feedbackEnc(subject) + "&body=" + feedbackEnc(lines.join("\r\n"));
  };
  const full = href(FEEDBACK_HEADINGS[kind]);
  return full.length <= FEEDBACK_MAIL_MAX ? full : href([]);
}

// The card's own id for a card's link, or null: the same rule for the GitHub link and the email link.
function feedbackCid(a, kind) {
  if (kind !== "reading") return null;
  const card = a.closest("article.card");
  const own = a.getAttribute("data-cid");
  return card && own !== null && own === card.id ? own : null;
}

function fillFeedback(root, page, here) {
  for (const a of root.querySelectorAll("a[data-fb]")) {
    const kind = a.getAttribute("data-fb");
    if (kind !== "broken" && kind !== "wish" && kind !== "reading") continue;
    a.setAttribute("href", feedbackHref(kind, page, here, feedbackCid(a, kind)));
  }
  for (const a of root.querySelectorAll("a[data-fbmail]")) {
    const kind = a.getAttribute("data-fbmail");
    if (kind !== "broken" && kind !== "wish" && kind !== "reading") continue;
    a.setAttribute("href", feedbackMailto(kind, page, here, feedbackCid(a, kind)));
  }
  // The "Or write to <address>" line is hidden in the markup, so a page with no script shows no empty "Or write to ." line; it is shown once the address is in.
  for (const s of root.querySelectorAll("[data-fbaddr]")) {
    s.textContent = FEEDBACK_EMAIL;
    const line = s.closest("[data-fbline]");
    if (line) line.removeAttribute("hidden");
  }
}
