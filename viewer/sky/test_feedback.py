"""Drift cell for the feedback links (Feedback buttons v1.2). The sky's two links name an issue form and a dropdown option of it; the expected hrefs are in test/fixtures/feedback-hrefs.json,
which holds a copy of the forms' field ids and option texts and the sha256 of that copy. This cell rebuilds the copy from .github/ISSUE_TEMPLATE/*.yml exactly as the fixture defines it
(its forms_pinned_from.definition) and asserts the two agree, so a form that changes without the copy changing is a red cell here, not a link that quietly stops filling a field.
Needs PyYAML (the cells say so loudly when it is missing; they do not pass without it):  python3 -I -B viewer/sky/test_feedback.py -v
"""
import copy, hashlib, json, os, shutil, tempfile, unittest

try:
    import yaml
except ImportError:  # a missing parser is a failure to measure, never a pass
    yaml = None

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", ".."))
FIXTURE = os.path.join(HERE, "test", "fixtures", "feedback-hrefs.json")
FORMS = os.path.join(REPO, ".github", "ISSUE_TEMPLATE")
# The copy of Luria's fixture (engram-agents/website, branch luria/feedback-buttons, tools/galaxy/fixtures/feedback-hrefs.json), by its sha256. Replacing it is a reviewed change that changes this value.
FIXTURE_SHA256 = "4990602249031fcfd2b4b65879c7904aa3cad73bec8bfb6c9ad09dc034db0da4"


def canon_sha(forms):
    return hashlib.sha256(json.dumps(forms, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")).hexdigest()


def rebuild(folder, files):
    """{<file>: {title, fields: {<id>: {type, options?}}}} from the form files in `folder`, as the fixture's definition says (markdown items skipped, nothing else kept)."""
    out = {}
    for f in files:
        with open(os.path.join(folder, f), encoding="utf-8") as fh:
            y = yaml.safe_load(fh)
        fields = {}
        for b in y["body"]:
            if b["type"] == "markdown":
                continue
            e = {"type": b["type"]}
            if b["type"] == "dropdown":
                e["options"] = list(b["attributes"]["options"])
            fields[b["id"]] = e
        out[f] = {"title": y["name"], "fields": fields}
    return out


class Drift(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if yaml is None:
            raise RuntimeError("PyYAML is required to rebuild the issue-forms copy; install it (pip install pyyaml). These cells do not pass without it.")
        with open(FIXTURE, "rb") as fh:
            cls.raw = fh.read()
        cls.fx = json.loads(cls.raw.decode("utf-8"))
        cls.pinned = cls.fx["forms_pinned_from"]["forms_sha256"]
        cls.files = cls.fx["forms_pinned_from"]["definition"]["files"]

    def test_the_committed_fixture_is_the_one_named_by_its_sha256(self):
        self.assertEqual(hashlib.sha256(self.raw).hexdigest(), FIXTURE_SHA256)

    def test_the_fixtures_own_copy_of_the_forms_has_the_hash_it_states(self):
        self.assertEqual(canon_sha(self.fx["forms"]), self.pinned)

    def test_the_forms_in_this_repository_rebuild_to_that_hash(self):
        got = rebuild(FORMS, self.files)
        self.assertEqual(canon_sha(got), self.pinned, "an issue form changed without the fixture's copy of it: rebuilt %s, the fixture says %s" % (canon_sha(got), self.pinned))
        self.assertEqual(got, self.fx["forms"])

    def test_the_sky_component_is_an_option_of_both_forms_the_sky_links_use(self):
        comp = "The sky (the map of stars)"
        for f in ("1-broken.yml", "4-wish.yml"):
            self.assertIn(comp, self.fx["forms"][f]["fields"]["component"]["options"], f)

    def test_the_form_fields_the_links_fill_exist(self):
        self.assertEqual(self.fx["forms"]["1-broken.yml"]["fields"]["address"]["type"], "input")
        self.assertEqual(self.fx["forms"]["1-broken.yml"]["fields"]["component"]["type"], "dropdown")
        self.assertEqual(self.fx["forms"]["4-wish.yml"]["fields"]["component"]["type"], "dropdown")

    def test_one_renamed_option_in_a_copy_of_a_form_is_caught(self):
        """The cell has teeth: the same rebuild over a temporary copy of the forms with one option renamed no longer matches the pinned hash."""
        with tempfile.TemporaryDirectory(prefix="forms-drift-") as tmp:
            for f in self.files:
                shutil.copy(os.path.join(FORMS, f), os.path.join(tmp, f))
            p = os.path.join(tmp, "1-broken.yml")
            with open(p, encoding="utf-8") as fh:
                text = fh.read()
            self.assertEqual(text.count("The sky (the map of stars)"), 1)
            with open(p, "w", encoding="utf-8") as fh:
                fh.write(text.replace("The sky (the map of stars)", "The sky (the star map)"))
            self.assertNotEqual(canon_sha(rebuild(tmp, self.files)), self.pinned)
        with tempfile.TemporaryDirectory(prefix="forms-drift-") as tmp:
            for f in self.files:
                shutil.copy(os.path.join(FORMS, f), os.path.join(tmp, f))
            self.assertEqual(canon_sha(rebuild(tmp, self.files)), self.pinned, "control: an unchanged copy still matches")


if __name__ == "__main__":
    unittest.main()
