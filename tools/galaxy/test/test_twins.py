"""Cells for the two checker twins (docs/LAYOUT.md, "Checker twins"). They need only python3.

    python3 -I -B tools/galaxy/test/test_twins.py -v

Two checkers of the website repository are kept here as byte-identical copies in tools/galaxy/. Each cell compares the
sha256 of one copy with the value written below. The website repository holds the same two values in
tools/checker-twins.test.mjs, so a change to one copy goes red on its side until both copies and both cells are changed
in one pair of pull requests.

CI does not run it: the reviewer does (docs/LAYOUT.md, rule 3).
"""
import hashlib
import os
import unittest

GALAXY = os.path.join(os.path.dirname(os.path.realpath(__file__)), "..")

TWINS = {
    "check-no-foreign-script.mjs": "c6cf83f77de446102d038f90a1a9b21635833f998f451cdc83690eeb9da4356e",
    "check-zh-link-font.mjs": "dc29de66222c75a7f0350c898fb643ba2728d1be08855df9d47750565ee8ddd3",
}


class CheckerTwins(unittest.TestCase):
    def check(self, name):
        with open(os.path.join(GALAXY, name), "rb") as f:
            got = hashlib.sha256(f.read()).hexdigest()
        self.assertEqual(
            got,
            TWINS[name],
            "%s changed: its twin in engram-agents/website (tools/%s) must change in the same pair of pull requests, "
            "and the sha256 in both cells with it" % (name, name),
        )

    def test_no_foreign_script_twin(self):
        self.check("check-no-foreign-script.mjs")

    def test_zh_link_font_twin(self):
        self.check("check-zh-link-font.mjs")


if __name__ == "__main__":
    unittest.main()
