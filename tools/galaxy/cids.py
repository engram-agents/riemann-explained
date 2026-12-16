"""The card ids of the readings: the table beside this file, cids.json, {statement name: "cN"}.

    python3 -I -B tools/galaxy/cids.py add <READINGS_DIR>

A reading's id is the #cN of a shared link (read.html#cN), so:
  - an id given to a statement never moves and is never given to another;
  - a new reading takes the next unused number: the highest in the whole table, retired entries included, plus 1;
  - a reading that is taken out of the build keeps its entry, so its number stays retired.
An id says nothing about where the card is on the page: the page order is the list's (make_list.py).
The build never gives an id: it refuses a listed reading that has no entry, and names the command above. That
command adds the missing readings, in sorted-name order, and changes or removes no entry. Commit the table.
"""
import json
import os
import re
import shlex
import sys

HERE = os.path.dirname(os.path.realpath(__file__))
sys.path.insert(0, HERE)      # -I leaves the script's folder off the path
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(HERE)), "viewer", "sky"))      # add_read, which make_list imports
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(HERE)), "viewer", "read"))      # make_list
sys.dont_write_bytecode = True

import make_list

TABLE = os.path.join(HERE, "cids.json")
CID = re.compile(r"c[1-9][0-9]*")


class Refused(Exception):
    pass


def _once(pairs):
    """json hook: json keeps the last of two equal keys without a word, so they are refused here."""
    out = {}
    for k, v in pairs:
        if k in out:
            raise Refused("cids.json has the statement %s twice" % k)
        out[k] = v
    return out


def load(path):
    """The table, checked. A table that is not there is refused: taken as empty, it would number from c1 again."""
    try:
        with open(path, encoding="utf-8") as f:
            table = json.load(f, object_pairs_hook=_once)
    except OSError as e:
        raise Refused("the card id table cids.json cannot be read: %s" % e)
    except ValueError as e:
        raise Refused("cids.json is not valid JSON in UTF-8: %s" % e)
    if not isinstance(table, dict):
        raise Refused('cids.json is not an object of {statement: "cN"}')
    bad = ["%s: %r" % (k, v) for k, v in table.items() if not (isinstance(v, str) and CID.fullmatch(v))]
    if bad:
        raise Refused('cids.json: not a card id ("c" and a positive number without a leading zero):\n  ' + "\n  ".join(bad))
    owners = {}
    for k, v in table.items():
        owners.setdefault(v, []).append(k)
    shared = ["%s: %s" % (v, ", ".join(ks)) for v, ks in owners.items() if len(ks) > 1]
    if shared:
        raise Refused("cids.json gives one number to two statements:\n  " + "\n  ".join(shared))
    return table


def assign(entries, table, readings_dir):
    """The list's entries, in the list's order, each with its "cid" from the table."""
    missing = [e["decl"] for e in entries if e["decl"] not in table]
    if missing:
        raise Refused("%d readings have no card id in tools/galaxy/cids.json:\n  %s\n"
                      "Give them the next unused numbers, then commit the table:\n"
                      "  python3 -I -B tools/galaxy/cids.py add %s"
                      % (len(missing), "\n  ".join(missing), shlex.quote(readings_dir)))
    return [dict(e, cid=table[e["decl"]]) for e in entries]


def add(readings_dir, path):
    """Give each reading of the folder that has no entry the next unused number. Returns [(statement, id)] added.
    The old entries keep their place and bytes (in a table this function wrote); the new ones follow them."""
    table = load(path)
    try:
        have, _ = make_list.listed(readings_dir)
    except OSError as e:
        raise Refused("the readings folder cannot be read: %s" % e)
    except make_list.Refused as e:
        raise Refused(str(e))
    new = sorted(have - set(table))
    if not new:
        return []
    top = max((int(v[1:]) for v in table.values()), default=0)
    added = [(decl, "c%d" % n) for n, decl in enumerate(new, top + 1)]
    table.update(added)
    text = json.dumps(table, ensure_ascii=False, indent=2) + "\n"
    with open(path + ".new", "w", encoding="utf-8", newline="") as f:
        f.write(text)
    os.replace(path + ".new", path)      # the table is replaced whole or not at all
    return added


def main(argv):
    if len(argv) != 3 or argv[1] != "add":
        print("usage: cids.py add <READINGS_DIR>", file=sys.stderr)
        return 2
    try:
        added = add(argv[2], TABLE)
    except Refused as e:
        print("cids: refused: %s" % e, file=sys.stderr)
        return 2
    for decl, cid in added:
        print(cid, decl)
    print("cids: added %d" % len(added))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
