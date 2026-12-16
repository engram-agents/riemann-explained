// The reader's download zip: a deterministic writer and a strict reader, with no dependency.
//
// Deterministic: entries sorted by name, one fixed timestamp, fixed modes, no extra fields, no comments. The
// same files give the same bytes with the same zlib; another zlib version may compress differently.
// Strict reader. It checks: entries back to back from byte 0 up to the central directory, and the end record last
// with no comment; names in strictly ascending order, plain ASCII, no leading slash, backslash or ".."; each local
// header's version-to-extra-length bytes and name equal to the central entry; no extra field or comment; each
// compressed stream ending exactly at its stated size; size and CRC. It does NOT check the "made by" field or the
// file attributes (for example a mode that an unzip program would treat as a link), and it says nothing about how
// a particular unzip program reads a file.
//
// Usage: node tools/galaxy/zip.mjs <reader folder>      writes the zip and its .sha256 into that folder
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateRawSync, inflateRawSync } from "node:zlib";

export const ZIP_NAME = "riemann-proof-reader-beta-0.zip";
export const SHA_NAME = `${ZIP_NAME}.sha256`;
export const ZIP_PREFIX = "riemann-proof-reader-beta-0/";
const DOS_DATE = ((2026 - 1980) << 9) | (11 << 5) | 29;
const DOS_TIME = 0;
const FILE_ATTR = (0o100644 << 16) >>> 0;
const DIR_ATTR = ((0o040755 << 16) | 0x10) >>> 0;
const MADE_BY = (3 << 8) | 20;

export const shaLine = (buf) => `${createHash("sha256").update(buf).digest("hex")}  ${ZIP_NAME}\n`;

// Every regular file under dir, keyed by its /-separated relative path. Anything else (a symlink, a socket)
// is listed in `irregular` and not followed.
export function readFolder(dir) {
  const files = new Map();
  const irregular = [];
  const walk = (rel) => {
    for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(r);
      else if (e.isFile()) files.set(r, readFileSync(join(dir, r)));
      else irregular.push(r);
    }
  };
  walk("");
  return { files: new Map([...files].sort(([a], [b]) => (a < b ? -1 : 1))), irregular };
}

// The directory entries a set of relative file names implies, the top folder included.
export function impliedDirs(names) {
  const dirs = new Set([ZIP_PREFIX]);
  for (const n of names) {
    const parts = n.split("/");
    for (let i = 1; i < parts.length; i++) dirs.add(`${ZIP_PREFIX}${parts.slice(0, i).join("/")}/`);
  }
  return dirs;
}

export function zipEntries(files) {
  return [
    ...[...impliedDirs(files.keys())].map((name) => ({ name, data: Buffer.alloc(0) })),
    ...[...files].map(([n, data]) => ({ name: ZIP_PREFIX + n, data })),
  ];
}

export function makeZip(entries) {
  const sorted = [...entries].sort((a, b) => Buffer.compare(Buffer.from(a.name), Buffer.from(b.name)));
  const local = [], central = [];
  let offset = 0;
  for (const { name, data } of sorted) {
    if (!/^[\x20-\x7e]+$/.test(name)) throw new Error(`zip: a name that is not plain ASCII: ${JSON.stringify(name)}`);
    const dir = name.endsWith("/");
    const method = dir ? 0 : 8;
    const body = dir ? Buffer.alloc(0) : deflateRawSync(data, { level: 9 });
    const nameBuf = Buffer.from(name);
    const common = Buffer.alloc(26); // version, flags, method, time, date, crc, sizes, name length, extra length
    common.writeUInt16LE(20, 0);
    common.writeUInt16LE(method, 4);
    common.writeUInt16LE(DOS_TIME, 6);
    common.writeUInt16LE(DOS_DATE, 8);
    common.writeUInt32LE(crc32(data), 10);
    common.writeUInt32LE(body.length, 14);
    common.writeUInt32LE(data.length, 18);
    common.writeUInt16LE(nameBuf.length, 22);
    const lh = Buffer.alloc(4);
    lh.writeUInt32LE(0x04034b50, 0);
    local.push(lh, common, nameBuf, body);
    const ch = Buffer.alloc(6);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(MADE_BY, 4);
    const tail = Buffer.alloc(14); // comment length, disk, internal attributes, external attributes, offset
    tail.writeUInt32LE(dir ? DIR_ATTR : FILE_ATTR, 6);
    tail.writeUInt32LE(offset, 10);
    central.push(ch, common, tail, nameBuf);
    offset += 30 + nameBuf.length + body.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(sorted.length, 8);
  end.writeUInt16LE(sorted.length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, cd, end]);
}

export function readZip(buf) {
  const bad = (why) => { throw new Error(`zip: ${why}`); };
  const e = buf.length - 22;
  if (e < 0 || buf.readUInt32LE(e) !== 0x06054b50 || buf.readUInt16LE(e + 20) !== 0) bad("no end record at the very end");
  if (buf.readUInt16LE(e + 4) !== 0 || buf.readUInt16LE(e + 6) !== 0) bad("more than one disk");
  const count = buf.readUInt16LE(e + 10);
  const cdSize = buf.readUInt32LE(e + 12), cdOffset = buf.readUInt32LE(e + 16);
  if (buf.readUInt16LE(e + 8) !== count || cdOffset + cdSize !== e) bad("the central directory does not end at the end record");
  const out = [];
  let c = cdOffset, next = 0, previous = null;
  for (let i = 0; i < count; i++) {
    if (c + 46 > e || buf.readUInt32LE(c) !== 0x02014b50) bad("a central directory entry is broken");
    const flags = buf.readUInt16LE(c + 8), method = buf.readUInt16LE(c + 10);
    const crc = buf.readUInt32LE(c + 16), csize = buf.readUInt32LE(c + 20), size = buf.readUInt32LE(c + 24);
    const nameLength = buf.readUInt16LE(c + 28);
    if (flags !== 0 || (method !== 0 && method !== 8)) bad("unexpected flags or method");
    if (buf.readUInt16LE(c + 30) !== 0 || buf.readUInt16LE(c + 32) !== 0) bad("an extra field or a comment");
    const nameBytes = buf.subarray(c + 46, c + 46 + nameLength);
    const name = nameBytes.toString("latin1");
    if (!/^[\x20-\x7e]+$/.test(name) || name.startsWith("/") || name.includes("\\") || name.split("/").includes("..")) bad(`unsafe name ${JSON.stringify(name)}`);
    if (previous !== null && Buffer.compare(previous, nameBytes) >= 0) bad(`names are not in strictly ascending order at ${name}`);
    previous = nameBytes;
    if (buf.readUInt32LE(c + 42) !== next) bad(`${name} does not start where the previous entry ends`);
    // Local header: signature, then the same 26 bytes as central bytes 6..31 (version .. extra length).
    if (next + 30 + nameLength > cdOffset || buf.readUInt32LE(next) !== 0x04034b50) bad(`broken local header for ${name}`);
    if (!buf.subarray(next + 4, next + 30).equals(buf.subarray(c + 6, c + 32)) || !buf.subarray(next + 30, next + 30 + nameLength).equals(nameBytes)) bad(`the local header of ${name} differs from the central directory`);
    const start = next + 30 + nameLength;
    if (start + csize > cdOffset) bad(`${name} overruns the central directory`);
    const raw = buf.subarray(start, start + csize);
    let data = raw;
    if (method === 8) {
      const r = inflateRawSync(raw, { info: true, maxOutputLength: size + 1 });
      if (r.engine.bytesWritten !== csize) bad(`${name} has bytes after its compressed stream`);
      data = r.buffer;
    }
    if (data.length !== size || crc32(data) !== crc) bad(`${name} does not match its size or checksum`);
    if (name.endsWith("/") && size !== 0) bad(`the folder entry ${name} has content`);
    out.push({ name, data: Buffer.from(data) });
    next = start + csize;
    c += 46 + nameLength;
  }
  if (next !== cdOffset || c !== e) bad("unread bytes in the file");
  return out;
}

export function writeReaderZip(dir) {
  const { files, irregular } = readFolder(dir);
  if (irregular.length > 0) throw new Error(`zip: not a regular file: ${irregular.join(", ")}`);
  files.delete(ZIP_NAME);
  files.delete(SHA_NAME);
  const zip = makeZip(zipEntries(files));
  writeFileSync(join(dir, ZIP_NAME), zip);
  writeFileSync(join(dir, SHA_NAME), shaLine(zip));
  return zip;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) {
    console.error("usage: node tools/galaxy/zip.mjs <reader folder>");
    process.exit(2);
  }
  const zip = writeReaderZip(process.argv[2]);
  process.stdout.write(`${ZIP_NAME}: ${zip.length} bytes; ${shaLine(zip)}`);
}
