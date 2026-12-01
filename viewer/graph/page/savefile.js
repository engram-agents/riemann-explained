/* page/savefile.js: the ONE audited place where the page hands a text file to the reader's download folder
   (the notes export, the unreadable-records file, the profile, and the profile's unreadable items). It is the one exception to "no anchor made outside the
   page's element creator": that creator refuses any link that is not an in-page hash, and a download link is
   exactly that. The file name is a fixed literal: for the kind "profile" the whole name, with no date; for every
   other kind a prefix by kind plus a digits-only date. Nothing from the
   text ever reaches a name, an attribute or a node: the text lives only inside the file's content.
   Every check runs before anything is built: the url object and the Blob constructor must be usable, the
   address the url object returns must be a string, and a failing revoke is swallowed (the save already
   happened) and never replaces the click's own error. Extra arguments are never read.
   Contract: test/savefile.test.mjs (S1 to S10) and test/savefile_kinds.test.mjs (the two profile kinds). */

const PROFILE_NAME = "riemann-profile.json";
const PREFIX = { notes: "reader-notes-", unreadable: "reader-notes-unreadable-", "unreadable-items": "riemann-profile-unreadable-" };
const DATE_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export function saveTextFile(args) {
  if (args === null || typeof args !== "object") throw new TypeError("saveTextFile: an argument object is required");
  const { doc, kind, text } = args;
  const url = args.url === undefined ? globalThis.URL : args.url;
  const BlobCtor = args.Blob === undefined ? globalThis.Blob : args.Blob;
  const dated = kind !== "profile"; /* the profile's name carries no date, and its date argument is never read */
  if (dated && (typeof kind !== "string" || !Object.prototype.hasOwnProperty.call(PREFIX, kind))) throw new TypeError("saveTextFile: kind must be notes, unreadable, profile or unreadable-items");
  const date = dated ? args.date : null;
  if (dated && (typeof date !== "string" || !DATE_RE.test(date))) throw new TypeError("saveTextFile: date must be YYYY-MM-DD digits");
  if (typeof text !== "string") throw new TypeError("saveTextFile: text must be a string");
  if (doc === null || typeof doc !== "object" || typeof doc.createElement !== "function") throw new TypeError("saveTextFile: doc with createElement is required");
  // The real URL is a class (a function with static methods), so a function is accepted as well as an object.
  if (url === null || (typeof url !== "object" && typeof url !== "function") || typeof url.createObjectURL !== "function" || typeof url.revokeObjectURL !== "function") throw new TypeError("saveTextFile: url with createObjectURL and revokeObjectURL is required");
  if (typeof BlobCtor !== "function") throw new TypeError("saveTextFile: Blob must be a constructor");
  const name = dated ? PREFIX[kind] + date + ".json" : PROFILE_NAME;
  const blob = new BlobCtor([text], { type: "application/json" });
  const href = url.createObjectURL(blob);
  if (typeof href !== "string") throw new TypeError("saveTextFile: createObjectURL must return a string");
  try {
    const a = doc.createElement("a");
    a.href = href;
    a.download = name;
    a.click();
  } finally {
    try { url.revokeObjectURL(href); } catch (_) { /* the save already happened; a failed revoke must not replace its outcome */ }
  }
  return { name };
}
