"""Cells for make_sky.py. They need only python3.

    python3 -I -B viewer/sky/test_sky.py -v

This repository has no CI: the reviewer runs it (docs/LAYOUT.md, rule 3).
"""
import hashlib
import os
import shutil
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.realpath(__file__))
PILL = os.path.join(HERE, "..", "..", "data", "galaxy", "pill.html")
sys.path.insert(0, HERE)      # -I leaves the script's folder off the path
sys.dont_write_bytecode = True


def read(path):
    with open(path, encoding="utf-8", newline="") as f:
        return f.read()


class Pin(unittest.TestCase):
    def folder(self, change):
        d = tempfile.mkdtemp(prefix="sky-pin-")
        self.addCleanup(shutil.rmtree, d)
        shutil.copy(os.path.join(HERE, "explorer.html"), os.path.join(d, "explorer.html"))
        with open(os.path.join(d, "explorer.html"), "ab") as f:
            f.write(change)
        return d

    def test_the_committed_page_has_the_pinned_sha_and_is_built(self):
        import make_sky
        self.assertEqual(make_sky.page(self.folder(b"")), make_sky.page())

    def test_a_page_whose_sha_does_not_match_the_pin_is_refused(self):
        import make_sky
        for change in (b"\n", b"<!-- one comment -->\n"):
            with self.subTest(change=change):
                with self.assertRaises(make_sky.Refused) as caught:
                    make_sky.page(self.folder(change))
                self.assertIn("sha256", str(caught.exception))


class Edits(unittest.TestCase):
    def source(self):
        return read(os.path.join(HERE, "explorer.html")), read(PILL)

    def test_every_edit_refuses_a_target_that_is_missing_or_doubled(self):
        import make_sky
        page, pill = self.source()
        make_sky.fill(page, pill)      # the control: the page as it is passes
        edits = make_sky.edits(pill)
        self.assertEqual([e[0] for e in edits], ["published switch", "wanted address", "page's own nav", "head", "icon link",
                                                 "wanted request", "intro about link", "nav home link", "key holds the hint", "navigation pill"])
        for what, old, _ in edits:
            self.assertEqual(page.count(old), 1, what)
            for label, bad, times in (("missing", page.replace(old, "x"), 0), ("doubled", page.replace(old, old + old), 2)):
                with self.subTest(edit=what, how=label):
                    with self.assertRaises(make_sky.Refused) as caught:
                        make_sky.fill(bad, pill)
                    self.assertIn("%s: expected its target once, found %d times" % (what, times), str(caught.exception))

    def test_the_build_switch_changes_the_code_line_and_leaves_the_comment(self):
        import make_sky
        page, pill = self.source()
        built = make_sky.fill(page, pill)
        self.assertIn("\n  const PUBLISHED = true;\n", built)
        self.assertNotIn("\n  const PUBLISHED = false;\n", built)
        comment = "`sed 's|const PUBLISHED = false;|const PUBLISHED = true;|' index.html > published/index.html`"
        self.assertEqual(page.count(comment), 1)
        self.assertEqual(built.count(comment), 1)

    def test_the_published_config_has_no_wanted_address_no_own_nav_and_leads_home(self):
        import make_sky
        built = make_sky.page()
        config = built[built.index("const CONFIG = PUBLISHED ? {"):]
        published = config[:config.index("} : {")]
        for part in ('wanted: "",', "nav: false,", 'introAbout: "home.html"'):
            self.assertIn(part, published)
        self.assertIn('["Home", "home.html"]', built)
        self.assertNotIn("fetch(CONFIG.wanted", built)
        self.assertEqual(built.count("const r = { ok: false, status: 0 };"), 1)
        self.assertEqual(built.count("await fetch("), 5)

    def test_a_page_that_names_the_wanted_address_anywhere_else_is_refused(self):
        import make_sky
        page, pill = self.source()
        for label, bad, with_pill in (("a comment in the page", page.replace("<body>", "<body><!-- /api/wanted -->"), pill),
                                      ("the pill", page, pill + "<!-- /api/wanted -->\n")):
            with self.subTest(label):
                with self.assertRaises(make_sky.Refused) as caught:
                    make_sky.fill(bad, with_pill)
                self.assertIn("api/wanted", str(caught.exception))

    def test_the_pill_block_is_appended_once_after_the_pages_script(self):
        import make_sky
        _, pill = self.source()
        built = make_sky.page()
        self.assertEqual(built.count('<nav class="atlaspill"'), 1)
        self.assertEqual(built.count("sky.html#s<index>"), 1)
        self.assertTrue(built.endswith("</script>\n" + make_sky.HEADER_CLEARS_PILL + pill + "</body>\n</html>\n"))
        self.assertEqual(built.count(make_sky.HEADER_CLEARS_PILL), 1)      # v7.9: the rule that keeps the subtitle clear of the pill, once, before the pill
        self.assertEqual(built.count('<h2>Key</h2><p class="keyhint">' + make_sky.HINT + '</p><ul id="keylist">'), 1)      # v7.9 QA fold: the Key holds the subtitle's sentence as its first line
        self.assertEqual(built.count("<p>" + make_sky.HINT + "</p></header>"), 1)      # and it is the subtitle's sentence, word for word (the two cannot drift apart)

    def test_the_head_is_the_one_line_form_and_the_icon_link_is_gone(self):
        import make_sky
        built = make_sky.page()
        self.assertTrue(built.startswith('<!doctype html>\n<html lang="en"><head><meta charset="utf-8">\n'))
        self.assertNotIn("<link", built)


class Numbers(unittest.TestCase):
    def stars(self, numbers):
        return {"stars": {"x": [0, 0, 0]}, "numbers": numbers}

    def test_one_entry_per_star_null_or_dotted_digits_no_repeats(self):
        import make_sky
        for good in (["4.6.16", None, "7"], [None, None, None], ["4.6", "4.61", "4.6.1"]):
            with self.subTest(good=good):
                make_sky.check_numbers(self.stars(good))

    def test_what_breaks_the_contract_is_refused(self):
        import make_sky
        cases = {"too short": ["1", None], "too long": ["1", None, None, None], "a number, not a string": [1, None, None],
                 "a word": ["Lemma 4", None, None], "empty": ["", None, None], "a trailing dot": ["4.", None, None],
                 "a double dot": ["4..6", None, None], "a trailing line break": ["4.6\n", None, None],
                 "non-ASCII digits": ["٤.٦", None, None], "a repeat": ["4.6", None, "4.6"], "not a list": {"0": "1"}}
        for label, bad in cases.items():
            with self.subTest(label):
                with self.assertRaises(make_sky.Refused) as caught:
                    make_sky.check_numbers(self.stars(bad))
                self.assertIn("numbers", str(caught.exception))

    def test_an_absent_field_is_accepted_here(self):
        import make_sky      # the page then behaves as before; refresh.py separately requires the field
        make_sky.check_numbers({"names": []})
        make_sky.check_numbers({"stars": {"x": [0]}, "numbers": None})


# The recorded build of the sky page: what make_sky.page() makes from explorer.html and the pinned pill. A change to the page changes these two values in the same PR, and the PR says why.
#   117,960 bytes, 3d4c0b5d585ba5b36179aaffc470a28b19bf10c7bebfad28a865512b63a87587: the move (riemann-explained PR 409), equal to the website's own build at engram-agents/website dec59c2b.
#   125,105 bytes, 2a2241bc0ca891d26883035e36a2236166ff2c8dd48d548f722d9b6604e7cc37: with the feedback links at the end of the Key panel (Feedback buttons v1.2), this value.
#   126,391 bytes, f12c4df8171578bde2f99d3bc7199ecaeb79f84f5cf267619906d0061a18bb8d: with the rule that keeps the subtitle clear of the site's pill (v7.9, 67 bytes more than the build before it, 126,324); the earlier lines are older builds.
#   126,557 bytes, feed91acb1aa0139a37be58f7bd36eeb98085ec9be9bbd322688425a2a510c89: (superseded before merge) the subtitle was not shown at 400 px and narrower, with the Key holding its sentence.
#   126,506 bytes, 594e7d306f2d346d90e738311a2eb7ff962072c3bed6165ea8d900bb0ec1b26f: the subtitle is not shown at 600 px and narrower, and the Key holds its sentence as its first line (v7.9 QA fold, Ariadne 49489, 49578 and 49831).
#   124,168 bytes, 500d555af1c0467cfe104ee1a2d972026845e703b16e6572d86b13c14c7c1bba: (superseded before merge) issue 377, first form: the title is the published one, a description and og head, the top comment moved to DESIGN.md, the made-up line served empty and no longer saying "prototype".
#   124,214 bytes, 38a2f538ffeb2c567ec4d87ba48252d1bd8c2b653d11b63c45be4f858434aa29: (superseded before merge) issue 377, second form: the description and og:description in the words ruled on the PR (the Galaxy card's headline clause).
#   124,291 bytes, 7b1cb735c5d49fc7b1f2229c52cc35419b40ca0dd3294476fe283e340daebf72: issue 377 A: the sample page with no data file says "made-up positions" again (the colleague read's note 1).
#   127,683 bytes, abfd865f2eea56f86d77d378e51ac1fb8a5bdc79f0ddc81652800e78864c4fb6: issue 377 C, this value: feedback by email from website PR 160 (v7.14), the whole feedback block in one closed tray at the end of the Key.
BUILT_SKY_SHA256 = "abfd865f2eea56f86d77d378e51ac1fb8a5bdc79f0ddc81652800e78864c4fb6"
BUILT_SKY_BYTES = 127683


class Acceptance(unittest.TestCase):
    """The built page is the recorded one: the two constants above change with the page, in the PR that changes it."""

    def test_the_built_sky_page_equals_the_recorded_build(self):
        import make_sky
        built = make_sky.page().encode("utf-8")
        got = (hashlib.sha256(built).hexdigest(), len(built))
        print("sky page: %d bytes, sha256 %s (recorded: %d bytes, %s)" % (got[1], got[0], BUILT_SKY_BYTES, BUILT_SKY_SHA256))
        self.assertEqual(got, (BUILT_SKY_SHA256, BUILT_SKY_BYTES))


# data/galaxy is compared with its PROVENANCE.md by tools/galaxy/test/test_pins.py.


if __name__ == "__main__":
    unittest.main()
