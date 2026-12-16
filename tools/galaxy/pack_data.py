#!/usr/bin/env python3
"""Turn the atlas data files into <script>-loadable files (no fetch needed).

Usage: python3 pack_data.py <pub dir> <out dir>

Writes <out>/data/<relative path>.js for every data file; each holds one
statement:  __atlasData("<relative path>", <value>);
Exit 2 with one stderr line on any refusal; nothing partial is written.
"""
import json
import os
import re
import shutil
import sys
import tempfile

TOP = ["stars.json", "meta.json", "readings.json"]
LEAN_RE = re.compile(r"^\d{3}\.json$")
EDGE_RE = re.compile(r"^edges-\d{3}\.bin\.b64\.txt$")
EDGE_FIXED = ("header.json", "routes.bin.b64.txt")


class Refused(Exception):
    pass


class ProtoKey(ValueError):
    pass


def no_proto_key(pairs):
    """json hook: a key "__proto__" (however escaped) is refused, because the JSON
    text is embedded as a JS object literal, where that key sets the prototype
    instead of making an own property."""
    for k, _ in pairs:
        if k == "__proto__":
            raise ProtoKey(k)
    return dict(pairs)


def collect(pub):
    """Return the sorted list of relative data paths, or raise Refused."""
    if not os.path.isdir(pub):
        raise Refused("pub dir missing: %s" % pub)
    missing = [f for f in TOP if not os.path.isfile(os.path.join(pub, f))]
    for f in EDGE_FIXED:
        if not os.path.isfile(os.path.join(pub, "edges", f)):
            missing.append("edges/" + f)
    if missing:
        raise Refused("expected file missing: " + ", ".join(missing))
    rels = list(TOP)
    odd = []
    for sub, ok in (("lean", lambda n: LEAN_RE.match(n)),
                    ("edges", lambda n: n in EDGE_FIXED or EDGE_RE.match(n))):
        d = os.path.join(pub, sub)
        if not os.path.isdir(d):
            continue  # an absent lean/ is accepted (zero files); see README
        for n in sorted(os.listdir(d)):
            p = os.path.join(d, n)
            if ok(n) and os.path.isfile(p):
                rels.append(sub + "/" + n)
            else:
                odd.append(sub + "/" + n)
    if odd:
        raise Refused("unexpected name in lean/ or edges/: " + ", ".join(odd))
    return sorted(rels)


def render(pub, rels):
    """Read and check every file; return {rel: js text}. Raises Refused."""
    outs, bad = {}, []
    for rel in rels:
        with open(os.path.join(pub, *rel.split("/")), "rb") as f:
            raw = f.read()
        try:
            text = raw.decode("utf-8")
        except UnicodeDecodeError:
            bad.append(rel + " (not UTF-8)")
            continue
        if rel.endswith(".json"):
            try:
                json.loads(text, object_pairs_hook=no_proto_key)
            except ProtoKey:
                bad.append(rel + ' (has a "__proto__" key: a JS object literal would drop it)')
                continue
            except ValueError:
                bad.append(rel + " (not valid JSON)")
                continue
            value = text.rstrip("\r\n").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
            # One data file is one line. Valid JSON has no raw line break inside a string, so lines join safely.
            if "\n" in value or "\r" in value:
                value = "".join(line.strip(" \t\r") for line in value.split("\n"))
        else:
            value = json.dumps(text)  # ensure_ascii: U+2028 cannot appear raw
        outs[rel] = "__atlasData(%s, %s);\n" % (json.dumps(rel), value)
    if bad:
        raise Refused("bad data file: " + ", ".join(bad))
    return outs


def inside(child, parent):
    c, p = os.path.realpath(child), os.path.realpath(parent)
    return c == p or c.startswith(p + os.sep)


def main(argv):
    if len(argv) != 3:
        print("usage: pack_data.py <pub dir> <out dir>", file=sys.stderr)
        return 2
    pub, out = argv[1], argv[2]
    try:
        if inside(out, pub):
            raise Refused("out dir is inside (or equal to) the pub dir")
        outs = render(pub, collect(pub))
    except Refused as e:
        print("pack_data: refused: %s" % e, file=sys.stderr)
        return 2
    os.makedirs(out, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix=".pack-tmp-", dir=out)
    try:
        total = 0
        for rel in sorted(outs):
            data = outs[rel].encode("utf-8")
            dest = os.path.join(tmp, *(rel + ".js").split("/"))
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            with open(dest, "wb") as f:
                f.write(data)
            total += len(data)
        final = os.path.join(out, "data")
        if os.path.exists(final):
            shutil.rmtree(final)
        os.rename(tmp, final)
    except BaseException:
        shutil.rmtree(tmp, ignore_errors=True)
        raise
    print("wrote %d files, %d bytes" % (len(outs), total))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
