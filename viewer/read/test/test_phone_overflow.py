"""Cells for the Readings page's sideways scroll on a phone (riemann-explained issue 373).

    python3 -I viewer/read/test/test_phone_overflow.py -v

Measured at 390 px on the built page before the fix (scrollWidth, sections folded / all open, read after
the layout settled): none 496/497; both rules below 390/471; both rules plus the links in the 'Rests on and used by'
and 'uses' lists 390/390 (360 px: 360/360). A second measurement gave 558/564 for the same files, with a different font
set. So three changes are owed: a long Lean name in a card heading must be allowed to break (shell.html: the heading rule is
global on purpose, the atlas node card has the same names), and a 'uses' link must not be white-space:nowrap
(desk/atlas.css; the link also says overflow-wrap:anywhere so it still breaks if it ever sits outside .tx, which
already says so), and the plain links in the 'Rests on and used by' and 'uses' lists must be allowed to break too
(desk/atlas.css).

These cells read the two source files, so they are green from sources alone. The check in a real browser
(document.documentElement.scrollWidth equals clientWidth at 360 and 390 px, folded and open) needs the built page
and waits for the step that moves the page's browser cells here.
"""
import os
import re
import unittest

HERE = os.path.dirname(os.path.realpath(__file__))
READ = os.path.dirname(HERE)      # viewer/read/, which holds shell.html and desk/


def decls(css, selector):
    """The declarations that apply to this exact selector, from top-level rules only: comments are removed, at-rule
    blocks (@media ...) are ignored, and where a property is set twice the last value wins. {property: value}."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    out, depth, start, buf = {}, 0, 0, ""
    top = []
    for k, ch in enumerate(css):
        if ch == "{":
            if depth == 0:
                buf = css[start:k].strip()
                start = k + 1
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                top.append((buf, css[start:k]))
                start = k + 1
    for sel, body in top:
        if sel.startswith("@") or "{" in body:
            continue
        if selector in [x.strip() for x in sel.split(",")]:
            for d in body.split(";"):
                if ":" in d:
                    prop, val = d.split(":", 1)
                    out[prop.strip().lower()] = val.strip().lower()
    return out


def rule(css, selector):
    d = decls(css, selector)
    return ";".join(f"{k}:{v}" for k, v in d.items()) if d else None


def read(rel):
    with open(os.path.join(READ, rel), encoding="utf-8") as f:
        return f.read()


def breaks_long_words(body):
    d = dict(x.split(":", 1) for x in body.split(";") if ":" in x)
    return d.get("overflow-wrap") in ("anywhere", "break-word") or d.get("word-break") == "break-all"


class Parser(unittest.TestCase):
    """The helper the other cells rely on: each case is one plausible-wrong stylesheet it must not be fooled by."""

    def test_a_comment_does_not_count(self):
        # the commented text carries its own semicolons, so a parser that keeps comments would read anywhere as the last value
        self.assertFalse(breaks_long_words(rule("h2 { overflow-wrap:normal; /*;overflow-wrap:anywhere;*/ }", "h2")))

    def test_a_media_block_does_not_count(self):
        css = "@media (min-width:9999px){ h2 { overflow-wrap:anywhere } } h2 { color:red }"
        self.assertFalse(breaks_long_words(rule(css, "h2")))

    def test_a_later_override_wins(self):
        self.assertFalse(breaks_long_words(rule("h2 { overflow-wrap:anywhere } h2 { overflow-wrap:normal }", "h2")))

    def test_a_selector_list_is_matched_by_exact_selector(self):  # control
        self.assertTrue(breaks_long_words(rule("h1, h2 { overflow-wrap:anywhere }", "h2")))
        self.assertIsNone(rule("article.card h2 { overflow-wrap:anywhere }", "h2"))

    def test_a_plain_rule_is_read(self):  # control
        self.assertTrue(breaks_long_words(rule("h2 { color:red; overflow-wrap:anywhere; }", "h2")))


class CardHeading(unittest.TestCase):
    def test_the_card_heading_rule_exists(self):  # control: the selector this cell reads is there
        self.assertIsNotNone(rule(read("shell.html"), "h2"))

    def test_a_long_lean_name_in_a_card_heading_may_break(self):
        self.assertTrue(breaks_long_words(rule(read("shell.html"), "h2") or ""))

    def test_the_heading_keeps_its_size_and_balance(self):  # control: the fix adds a property, it does not replace the rule
        body = rule(read("shell.html"), "h2")
        self.assertIn("font-size:1.2rem", body.replace(" ", ""))
        self.assertIn("text-wrap:balance", body.replace(" ", ""))


class UsesLinks(unittest.TestCase):
    def test_the_useref_rule_exists(self):  # control
        self.assertIsNotNone(rule(read("desk/atlas.css"), ".useref"))

    def test_a_uses_link_is_not_nowrap(self):
        self.assertNotRegex(rule(read("desk/atlas.css"), ".useref"), r"white-space\s*:\s*nowrap")

    def test_a_long_name_in_a_uses_link_may_break(self):
        self.assertTrue(breaks_long_words(rule(read("desk/atlas.css"), ".useref") or ""))

    def test_the_link_keeps_its_weight_and_margin(self):  # control
        body = rule(read("desk/atlas.css"), ".useref").replace(" ", "")
        self.assertIn("font-weight:600", body)
        self.assertIn("margin-left:.25em", body)


class RestsAndUsedByLinks(unittest.TestCase):
    """A second reading: with 'Rests on and used by' open the page was still too wide, because its long Lean-name links are
    plain links with no class. Measured with exactly this rule injected: 390 and 360 open."""

    def test_a_link_in_the_rests_list_may_break(self):
        self.assertTrue(breaks_long_words(rule(read("desk/atlas.css"), "details.rests a") or ""))

    def test_a_link_in_a_uses_list_may_break(self):
        self.assertTrue(breaks_long_words(rule(read("desk/atlas.css"), "ul.uses a") or ""))


class OtherNowrapIsUntouched(unittest.TestCase):
    def test_the_visually_hidden_helper_keeps_its_nowrap(self):  # control: nowrap on .vh is correct and must stay
        self.assertRegex(rule(read("desk/desk.css"), ".vh"), r"white-space\s*:\s*nowrap")


if __name__ == "__main__":
    unittest.main()
