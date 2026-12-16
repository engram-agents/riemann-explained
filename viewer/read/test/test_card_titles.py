"""Cells for the reading cards' headings.

    python3 -I viewer/read/test/test_card_titles.py -v

The rule:
  (a) When a star's display name is its declaration's last name part (a Lean name, not a number such as
      "Theorem 1.4.69"), the card heading is the plain title alone.
  (b) With no title either, the heading is "Unnamed result".
  A numbered display name keeps its title after it, exactly as before.

The cells here are green from sources and fixtures alone. The cells over the built page (public/riemann-galaxy/
read.html) are in test_card_titles_built.py, which is not in this repository yet.
"""
import html
import os
import re
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.realpath(__file__))
READ = os.path.dirname(HERE)      # viewer/read/
ROOT = os.path.dirname(os.path.dirname(READ))      # this repository's top folder
sys.path.insert(0, os.path.join(ROOT, "tools", "galaxy"))      # cited, build_lean
sys.path.insert(0, os.path.join(ROOT, "viewer", "sky"))      # add_read
sys.path.insert(0, READ)      # make, make_list
sys.dont_write_bytecode = True
MD = "## Proof\n1. One step.\n## What this proof uses\n## About this proof\nWords.\n## Not opened\n"


def heading(card_html):
    return html.unescape(re.search(r"<h2>(.*?)</h2>", card_html, re.S).group(1))


class FixtureCard(unittest.TestCase):
    """Build one card with a chosen display name, declaration and title."""

    def setUp(self):
        import make
        self.make = make
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        with open(os.path.join(self.dir.name, "r.md"), "w", encoding="utf-8") as f:
            f.write(MD)
        sky, resolver, stars = make._SKY, make.RESOLVER, dict(make.STAR_IDX)

        def restore():
            make._SKY, make.RESOLVER = sky, resolver
            make.STAR_IDX.clear()
            make.STAR_IDX.update(stars)
            make.panels.clear()
            make.STEPLOG.clear()
            make.ATLAS_CARDS.clear()

        self.addCleanup(restore)
        make.RESOLVER = type("Lines", (), {"lines_of": staticmethod(lambda rel: ["theorem a : True := by"])})

    def card(self, decl, display, title):
        make = self.make
        make._SKY = {"display": [display]}
        make.STAR_IDX[decl] = 0
        return make.card({"decl": decl, "cid": "c9", "file": "A.lean", "stmt": [1, 1], "title": title, "statement": None,
                          "text": os.path.join(self.dir.name, "r.md"), "by": "W", "read_by": "R", "read_on": "2026-01-02"})


class Headings(FixtureCard):
    def test_a_lean_name_with_a_title_shows_the_title_alone(self):  # c24's shape
        got = self.card("Mod.exists_padicRep", "exists_padicRep", "The representation for one embedding")
        self.assertEqual(heading(got), "The representation for one embedding")

    def test_a_lean_name_with_no_title_is_an_unnamed_result(self):  # c54's shape
        got = self.card("Mod.sphericalCompat_std", "sphericalCompat_std", None)
        self.assertEqual(heading(got), "Unnamed result")

    def test_a_lean_name_without_an_underscore_is_still_a_lean_name(self):  # c78's shape: riemannHypothesis
        got = self.card("Mod.riemannHypothesis", "riemannHypothesis", None)
        self.assertEqual(heading(got), "Unnamed result")

    def test_a_numbered_name_keeps_its_title_after_it(self):  # c1's shape, unchanged
        got = self.card("New.grh", "Theorem 1.4.69", "No zero right of the critical line")
        self.assertEqual(heading(got), "Theorem 1.4.69 · No zero right of the critical line")

    def test_a_numbered_name_with_no_title_stays_the_number_alone(self):  # not an unnamed result
        got = self.card("A.a", "Lemma 1", None)
        self.assertEqual(heading(got), "Lemma 1")

    def test_the_declaration_may_have_many_dotted_parts(self):
        got = self.card("A.B.C.exists_galois_rep", "exists_galois_rep", None)
        self.assertEqual(heading(got), "Unnamed result")

    def test_a_display_name_that_is_not_the_last_name_part_is_kept(self):
        # a hand display name that merely contains underscores but is not this declaration's own name
        got = self.card("A.b", "some_other_name", "A title")
        self.assertEqual(heading(got), "some_other_name · A title")

    def lean_panel(self):
        return [b for _pid, kind, _t, b in self.make.panels if kind == "lean"][0]

    def test_a_card_whose_heading_dropped_the_lean_name_opens_its_lean_panel_on_that_name(self):
        self.card("Mod.exists_padicRep", "exists_padicRep", "The representation for one embedding")
        text = html.unescape(re.sub(r"<[^>]*>", "", self.lean_panel()))
        self.assertTrue(text.startswith("exists_padicRep"), text[:80])

    def test_a_numbered_card_keeps_its_lean_panel_exactly_as_before(self):
        self.card("New.grh", "Theorem 1.4.69", "No zero right of the critical line")
        self.assertEqual(self.lean_panel(), self.make.lean_block("A.lean", 1, 1))

    def test_an_empty_title_counts_as_no_title(self):
        self.assertEqual(heading(self.card("Mod.exists_x", "exists_x", "")), "Unnamed result")
        self.assertEqual(heading(self.card("A.a", "Lemma 1", "")), "Lemma 1")

    def test_a_display_name_that_only_ends_the_declaration_is_not_its_last_part(self):
        # "bar" is a suffix of "foo_bar" but not the last dotted part, so this is not a Lean-name card
        got = self.card("A.foo_bar", "bar", "A title")
        self.assertEqual(heading(got), "bar \u00b7 A title")
        self.assertNotIn('class="leanname"', self.lean_panel())

    def test_the_lean_name_is_escaped_in_its_panel_line(self):
        self.card("A.a&b", "a&b", "T")
        panel = self.lean_panel()
        self.assertIn('<p class="leanname">a&amp;b</p>', panel)
        self.assertNotIn("a&b<", panel)

    def test_the_name_line_is_in_the_card_when_it_has_no_statement(self):  # the Lean block is shown inline there
        got = self.card("Mod.exists_x", "exists_x", None)
        self.assertEqual(got.count('class="leanname"'), 1)
        self.assertEqual(self.card("A.a", "Lemma 1", None).count('class="leanname"'), 0)

    def test_the_atlas_name_of_a_numbered_card_is_unchanged(self):
        self.card("New.grh", "Theorem 1.4.69", "No zero right of the critical line")
        self.assertEqual(self.make.ATLAS_CARDS[-1]["name"], "Theorem 1.4.69 \u00b7 No zero right of the critical line")

    def test_the_atlas_entry_carries_the_same_heading(self):
        self.card("Mod.exists_padicRep", "exists_padicRep", "The representation for one embedding")
        self.assertEqual(self.make.ATLAS_CARDS[-1]["name"], "The representation for one embedding")


class LeanNameStyle(unittest.TestCase):
    def test_the_name_line_has_a_rule_that_lets_a_long_name_break(self):
        with open(os.path.join(READ, "shell.html"), encoding="utf-8") as f:
            css = f.read()
        m = re.search(r"\.leanname\s*\{([^}]*)\}", css)
        self.assertIsNotNone(m, "no .leanname rule in shell.html")
        self.assertRegex(m.group(1), r"overflow-wrap\s*:\s*anywhere")


class TitleData(unittest.TestCase):
    def test_the_final_theorem_has_a_title_entry_keyed_by_its_declaration(self):
        import json
        with open(os.path.join(ROOT, "data", "galaxy", "beta0_titles.json"), encoding="utf-8") as f:
            titles = {e["decl"]: e["title"] for e in json.load(f)}
        with open(os.path.join(ROOT, "tools", "galaxy", "cids.json"), encoding="utf-8") as f:
            cids = json.load(f)
        self.assertEqual(cids["riemannHypothesis"], "c78")
        self.assertEqual(titles.get("riemannHypothesis"), "The Riemann hypothesis, as Mathlib states it")


class TitleOrder(unittest.TestCase):
    """A title that is not part of the old order must not move its card (card ids and page order are permanent)."""

    def setUp(self):
        import make_list
        self.make_list = make_list
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)

    def entries(self, beta0, names):
        d = self.tmp.name
        for n in names:
            with open(os.path.join(d, n + self.make_list.MD), "w", encoding="utf-8") as f:
                f.write("x")
            with open(os.path.join(d, n + self.make_list.SIDE), "w", encoding="utf-8") as f:
                f.write('{"by":"W","second_read_by":"R","date":"2026-01-02","statement":"S"}')
        recs = [[n + ".lean", 1, 2, 3, False] for n in names]
        got, _ = self.make_list.build_list(d, list(names), recs, beta0, list(names))      # no number: each shows its own name
        return [(e["decl"], e["title"]) for e in got]

    def test_a_title_flagged_unordered_is_used_but_the_card_stays_in_the_sorted_part(self):
        beta0 = [{"decl": "b", "title": "B title"}, {"decl": "m", "title": "m title", "ordered": False}]
        got = self.entries(beta0, ["a", "b", "m", "z"])      # the sorted part is in the order of the rows' words: "a", "m title", "z"
        self.assertEqual(got, [("b", "B title"), ("a", None), ("m", "m title"), ("z", None)])

    def test_an_ordinary_entry_still_moves_its_card_into_the_old_order(self):  # control: the flag is what keeps the order
        beta0 = [{"decl": "b", "title": "B title"}, {"decl": "m", "title": "M title"}]
        got = self.entries(beta0, ["a", "b", "m", "z"])
        self.assertEqual([d for d, _ in got], ["b", "m", "a", "z"])

    def test_rows_with_no_number_sort_by_their_words_without_case_first(self):  # casefold: "alpha" before "Beta"; a plain sort puts "Beta" first
        got = self.entries([], ["Beta", "alpha"])
        self.assertEqual([d for d, _ in got], ["alpha", "Beta"])


if __name__ == "__main__":
    unittest.main()
