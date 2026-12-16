"""Cells for the card ids as a RECORD (docs/LAYOUT.md, rule 7: a reading's card id, `#cN`, never moves). They need only python3.

    python3 -I -B tools/galaxy/test/test_cids_record.py -v

`tools/galaxy/cids.json` is a record, not an output: `cids.py` only adds entries. A table started again would number
from c1 and break the `#cN` links that readers have shared. `fixtures/cids-at-move.json` is the table as it was on the
day the reader's page makers moved into this repository. It is never regenerated: a later table must hold every entry of it with the
same number. Extra entries (readings added since) pass.

CIDS_TABLE names another table to read instead of tools/galaxy/cids.json (the plants of the cells use it).
"""
import hashlib
import json
import os
import re
import tempfile
import unittest

HERE = os.path.dirname(os.path.realpath(__file__))
FIXTURE = os.path.join(HERE, "fixtures", "cids-at-move.json")
TABLE = os.environ.get("CIDS_TABLE") or os.path.join(HERE, "..", "cids.json")
FIXTURE_SHA256 = "fa7526761924bf166ac9fad4c403444e43b6b33ceaab6586a5f01abbf8cb770d"
CID = re.compile(r"c[1-9][0-9]*")


def load(path):
    """{name: "cN"} from a table file; a name written twice, a value that is not a card id or a table that is not an object
    is an error, not a pass."""
    def once(pairs):
        out = {}
        for k, v in pairs:
            if k in out:
                raise ValueError("the name %s is written twice" % k)
            out[k] = v
        return out
    with open(path, encoding="utf-8") as f:
        table = json.load(f, object_pairs_hook=once)
    if not isinstance(table, dict) or any(not (isinstance(v, str) and CID.fullmatch(v)) for v in table.values()):
        raise ValueError("%s is not an object of {name: card id}" % path)
    return table


def broken(fixture, table):
    """What is wrong with `table` as a continuation of `fixture`: [str]. Empty when it is a continuation."""
    out = []
    for name, cid in fixture.items():
        if name not in table:
            out.append("%s (%s) is no longer in the table" % (name, cid))
        elif table[name] != cid:
            out.append("%s was %s and is now %s" % (name, cid, table[name]))
    owners = {}
    for name, cid in table.items():
        owners.setdefault(cid, []).append(name)
    out += ["%s is held by %d names: %s" % (cid, len(ns), ", ".join(sorted(ns))) for cid, ns in sorted(owners.items()) if len(ns) > 1]
    return out


def number(cid):
    return int(cid[1:])


class Record(unittest.TestCase):
    def test_the_table_holds_every_entry_of_the_day_of_the_move_with_its_number(self):
        self.assertEqual(broken(load(FIXTURE), load(TABLE)), [])

    def test_the_fixture_is_the_one_that_was_committed(self):  # it is never regenerated
        with open(FIXTURE, "rb") as f:
            self.assertEqual(hashlib.sha256(f.read()).hexdigest(), FIXTURE_SHA256)


class Plants(unittest.TestCase):
    """Each plant is a change to the fixture's own entries, which `broken` must name; the unchanged table, and one with a
    new entry on the next number, pass."""

    def setUp(self):
        self.fixture = load(FIXTURE)
        self.table = dict(self.fixture)
        self.first = next(iter(self.fixture))
        self.top = max(number(c) for c in self.fixture.values())

    def test_the_unchanged_table_passes(self):  # control
        self.assertEqual(broken(self.fixture, self.table), [])

    def test_a_new_entry_with_the_next_number_passes(self):  # control: the record grows
        self.table["New.reading"] = "c%d" % (self.top + 1)
        self.assertEqual(broken(self.fixture, self.table), [])

    def test_a_dropped_entry_is_named(self):
        del self.table[self.first]
        self.assertEqual(len(broken(self.fixture, self.table)), 1)
        self.assertIn(self.first, broken(self.fixture, self.table)[0])

    def test_a_changed_number_is_named(self):
        self.table[self.first] = "c%d" % (self.top + 1)
        self.assertEqual(len(broken(self.fixture, self.table)), 1)
        self.assertIn("is now c%d" % (self.top + 1), broken(self.fixture, self.table)[0])

    def test_a_number_given_to_a_second_name_is_named(self):
        self.table["New.reading"] = self.fixture[self.first]
        got = broken(self.fixture, self.table)
        self.assertEqual(len(got), 1)
        self.assertIn("held by 2 names", got[0])

    def test_a_table_started_again_from_c1_is_named_for_every_entry_that_moved(self):
        again = {name: "c%d" % n for n, name in enumerate(sorted(self.fixture), 1)}
        self.assertGreater(len(broken(self.fixture, again)), 0)

    def test_a_name_written_twice_is_an_error(self):
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, "t.json")
            with open(path, "w", encoding="utf-8") as f:
                f.write('{"A.a": "c1", "A.a": "c2"}')
            with self.assertRaises(ValueError):
                load(path)


if __name__ == "__main__":
    unittest.main()
