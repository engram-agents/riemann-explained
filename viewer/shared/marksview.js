/* ---- marks and bookmarks: the pages' in-memory shape <-> the profile store (marks.js), one copy built into both pages ----
   The pages keep their marks as { "<statement>|<hash12>": "follow" | "question" | "object", "<statement>|node": ... } and their bookmarks as a
   list of statements. The store keeps one record per mark under the address "<statement>~<hash12>" (a step) or "<statement>" (the whole
   result), with the states followed / unsure / objected, and one record per bookmark under the statement. Nothing here touches storage. */
const PAGE_OF_STATE = { followed: "follow", unsure: "question", objected: "object" };
const STATE_OF_PAGE = { follow: "followed", question: "unsure", object: "objected" };
const KEY_SUFFIX = /^[0-9a-f]{12}$/;
/* the key is split at its LAST "|" (a statement may hold one); a suffix that is neither "node" nor 12 lower-case hex is no key of ours */
function addressOfKey(key) {
  const at = key.lastIndexOf("|");
  if (at < 1) return null;
  const statement = key.slice(0, at), suffix = key.slice(at + 1);
  if (suffix === "node") return statement;
  return KEY_SUFFIX.test(suffix) ? statement + "~" + suffix : null;
}
function keyOfAddress(address) {
  const at = address.lastIndexOf("~");
  return at < 0 ? address + "|node" : address.slice(0, at) + "|" + address.slice(at + 1);
}
/* the store's list of marks -> the pages' record; a state or an address that is not ours is left out (the store counts it as unreadable) */
function marksFromList(list) {
  const out = {};
  for (const m of list) {
    const word = Object.prototype.hasOwnProperty.call(PAGE_OF_STATE, m.state) ? PAGE_OF_STATE[m.state] : null;
    const at = m.address.lastIndexOf("~");
    if (word === null || (at >= 0 && !KEY_SUFFIX.test(m.address.slice(at + 1)))) continue;
    out[keyOfAddress(m.address)] = word;
  }
  return out;
}
/* the store's list of bookmarks -> the statements, newest first by the time kept, then by address */
function bookmarksFromList(list) {
  return list.slice().sort((a, b) => (a.created < b.created ? 1 : a.created > b.created ? -1 : a.address < b.address ? -1 : a.address > b.address ? 1 : 0)).map((b) => b.address);
}
/* What openMarks is given. names are the page's spelling (the private prefix already stripped), sky is the star file as the page fetched it.
   The sky part of the open gets names and the file's own hash only when names is an array as long as the file's name count and the hash is
   64 lower-case hex; otherwise neither, and that part waits. */
function openOptions(storage, names, sky) {
  const n = sky && Array.isArray(sky.display) ? sky.display.length : -1;
  const good = Array.isArray(names) && names.length > 0 && sky && names.length === n && Array.isArray(sky.numbers) && sky.numbers.length === n
    && typeof sky.node_order_sha256 === "string" && /^[0-9a-f]{64}$/.test(sky.node_order_sha256);
  return good ? { storage, names, nodeOrderSha256: sky.node_order_sha256 } : { storage };
}
