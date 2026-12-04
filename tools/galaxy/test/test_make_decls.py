"""Cells for tools/galaxy/make_decls.py, which writes data/galaxy/decls.json from a build's compiled Lean index
files (`*.ilean`). They need only python3.

    python3 -I -B tools/galaxy/test/test_make_decls.py -v

One cell runs only when the environment variable ILEAN_DIR names a build's `lib/lean` folder: it compares the
script's output over that folder with the committed file.

CI does not run it: the reviewer does (docs/LAYOUT.md, rule 3).
"""
import contextlib
import importlib.util
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest import mock

HERE = os.path.dirname(os.path.realpath(__file__))
SCRIPT = os.path.join(HERE, "..", "make_decls.py")
FLOOR = os.path.join(HERE, "..", "..", "check_python_floor.py")
COMMITTED = os.path.join(HERE, "..", "..", "..", "data", "galaxy", "decls.json")

R = [1, 0, 2, 7, 1, 8, 1, 11]      # eight different-looking numbers, not in sorted order
S = [30, 5, 29, 4, 28, 3, 27, 2]
OLD_OUT = b"what was there before\n"


def load(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def ilean(module, decls, version=5):
    return json.dumps({"directImports": [], "version": version, "references": {}, "module": module, "decls": decls},
                      ensure_ascii=False).encode("utf-8")


def snapshot(folder):
    """Every entry under `folder` with its kind and, for a regular file, its bytes."""
    out = {}
    for top, dirs, names in os.walk(folder):
        for n in dirs + names:
            p = os.path.join(top, n)
            if os.path.islink(p):
                out[p] = ("link", os.readlink(p))
            elif os.path.isfile(p):
                with open(p, "rb") as f:
                    out[p] = ("file", f.read())
            else:
                out[p] = ("other", None)
    return out


class Cells(unittest.TestCase):
    def setUp(self):
        base = tempfile.mkdtemp(prefix="decls-")
        self.addCleanup(shutil.rmtree, base)
        self.base = base
        self.lib = os.path.join(base, "lib")
        self.where = os.path.join(base, "out")
        os.mkdir(self.lib)
        os.mkdir(self.where)
        self.out = os.path.join(self.where, "decls.json")

    def put(self, name, data, folder=None):
        path = os.path.join(folder or self.lib, name)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "wb") as f:
            f.write(data)
        return path

    def good(self):
        self.put("Good.ilean", ilean("Good", {"g": R}))

    def run_script(self, *args, cwd=None):
        p = subprocess.run([sys.executable, "-I", "-B", SCRIPT] + list(args), stdin=subprocess.DEVNULL,
                           capture_output=True, cwd=cwd or self.base, timeout=60)
        return p.returncode, p.stdout.decode("utf-8", "replace"), p.stderr.decode("utf-8", "replace")

    def build(self):
        return self.run_script("--ilean-dir", self.lib, "--out", self.out)

    def written(self):
        rc, o, e = self.build()
        self.assertEqual((rc, e), (0, ""))
        self.assertEqual(os.listdir(self.where), ["decls.json"])
        with open(self.out, "rb") as f:
            return f.read()

    def refused(self, *starts):
        """The run is refused with exactly one stderr line per entry of `starts` (each a (start, part) pair, in the
        order the lines must come), and the output is neither created nor changed. Returns the lines."""
        before = snapshot(self.lib)
        lines = None
        for old in (None, OLD_OUT):
            if old is not None:
                self.put("decls.json", old, self.where)
            rc, o, e = self.build()
            self.assertEqual(rc, 1, e)
            self.assertNotIn("Traceback", e)
            self.assertTrue(e.endswith("\n"), e)
            lines = e[:-1].split("\n")
            self.assertEqual(len(lines), len(starts), lines)
            for line, (start, part) in zip(lines, starts):
                self.assertTrue(line.startswith(start + ": "), (start, line))
                self.assertIn(part, line[len(start):])
            if old is None:
                self.assertEqual(os.listdir(self.where), [])
            else:
                self.assertEqual(snapshot(self.where), {self.out: ("file", OLD_OUT)})
        self.assertEqual(snapshot(self.lib), before)
        return lines


class Output(Cells):
    def test_the_bytes_are_sorted_compact_utf8_with_one_newline(self):
        self.put("Zeta.ilean", ilean("Zeta", {"z": R, "a": S}))
        self.put("New/Sub/Mod.ilean", ilean("New.Sub.Mod", {"New.ζ_ne": S, "B": R, "a": R}))
        self.put("Empty.ilean", ilean("Empty", {}))
        want = ('{"Empty":{},"New.Sub.Mod":{"B":[1,0,2,7,1,8,1,11],"New.ζ_ne":[30,5,29,4,28,3,27,2],'
                '"a":[1,0,2,7,1,8,1,11]},"Zeta":{"a":[30,5,29,4,28,3,27,2],"z":[1,0,2,7,1,8,1,11]}}\n').encode("utf-8")
        self.assertEqual(self.written(), want)

    def test_the_report_counts_modules_and_declarations(self):
        self.put("A.ilean", ilean("A", {"x": R, "y": S}))
        self.put("B.ilean", ilean("B", {}))
        rc, o, e = self.build()
        self.assertEqual((rc, e), (0, ""))
        self.assertEqual(o, "make_decls.py: wrote 2 modules, 2 declarations\n")

    def test_other_files_are_ignored(self):
        self.good()
        self.put("Good.olean", b"\x00\xff not json")
        self.put("Good.ilean.hash", b"123")
        self.put("Other.ILEAN", b"not json")
        self.put("sub/notes.json", b"{")
        os.symlink("Good.olean", os.path.join(self.lib, "link-to-a-file"))
        os.symlink("no-such-thing", os.path.join(self.lib, "dangling"))
        if hasattr(os, "mkfifo"):
            os.mkfifo(os.path.join(self.lib, "pipe"))
        self.assertEqual(self.written(), b'{"Good":{"g":[1,0,2,7,1,8,1,11]}}\n')

    def test_the_folder_given_may_itself_be_a_link(self):
        self.good()
        link = os.path.join(self.base, "liblink")
        os.symlink(self.lib, link)
        rc, o, e = self.run_script("--ilean-dir", link + os.sep, "--out", self.out)
        self.assertEqual((rc, e), (0, ""))

    def test_an_existing_output_is_replaced_and_keeps_its_mode(self):
        self.good()
        self.put("decls.json", OLD_OUT, self.where)
        os.chmod(self.out, 0o640)
        self.assertEqual(self.written(), b'{"Good":{"g":[1,0,2,7,1,8,1,11]}}\n')
        self.assertEqual(os.stat(self.out).st_mode & 0o777, 0o640)

    def test_a_new_output_gets_the_ordinary_mode(self):
        self.good()
        mask = os.umask(0o022)
        try:
            self.written()
        finally:
            os.umask(mask)
        self.assertEqual(os.stat(self.out).st_mode & 0o777, 0o644)

    def test_a_new_output_follows_another_umask(self):
        self.good()
        mask = os.umask(0o027)
        try:
            self.written()
        finally:
            os.umask(mask)
        self.assertEqual(os.stat(self.out).st_mode & 0o777, 0o640)

    def test_nothing_from_the_folder_is_run_and_nothing_is_written_under_it(self):
        self.good()
        marker = os.path.join(self.base, "ran")
        trap = ("open(%r, 'w').close()\n" % marker).encode()
        for name in ("json.py", "os.py", "argparse.py", "tempfile.py", "sitecustomize.py"):
            self.put(name, trap)
        before = snapshot(self.lib)
        rc, o, e = self.run_script("--ilean-dir", ".", "--out", self.out, cwd=self.lib)
        self.assertEqual((rc, e), (0, ""))
        self.assertFalse(os.path.exists(marker))
        self.assertEqual(snapshot(self.lib), before)


class BadFile(Cells):
    def one(self, data, part):
        self.good()
        self.put("New/Bad.ilean", data)
        self.refused(("New/Bad.ilean", part))
        os.remove(self.out)

    def test_not_a_utf8_json_object(self):
        whole = ilean("New.Bad", {})
        for data in (b"", b"{", b"\xff\xfe", b"[]", b"5", b'"x"', b"null", b"\xef\xbb\xbf" + whole, whole + b"{}",
                     whole.decode().encode("utf-16"), whole.replace(b'"references": {}', b'"references": NaN'),
                     b"[" * 100000, b'{"version": ' + b"9" * 6000 + b"}"):
            with self.subTest(data=data[:40]):
                self.setUp()
                self.one(data, "JSON")

    def test_a_version_that_is_not_the_int_5(self):
        for version in (4, 6, "5", True, None, 5.0, [5]):
            with self.subTest(version=version):
                self.setUp()
                self.one(ilean("New.Bad", {}, version), "version")

    def test_a_missing_version(self):
        self.one(b'{"module":"New.Bad","decls":{}}', "version")

    def test_a_module_missing_or_not_text(self):
        for data in (b'{"version":5,"decls":{}}', ilean(None, {}), ilean(5, {}), ilean(["New.Bad"], {})):
            with self.subTest(data=data):
                self.setUp()
                self.one(data, "module")

    def test_a_module_that_is_not_the_path(self):
        for module in ("Bad", "New/Bad", "New.Bad.ilean", "new.bad", "New.Bad ", ""):
            with self.subTest(module=module):
                self.setUp()
                self.one(ilean(module, {}), "module")

    def test_decls_missing_or_not_an_object(self):
        for data in (b'{"version":5,"module":"New.Bad"}', ilean("New.Bad", []), ilean("New.Bad", None),
                     ilean("New.Bad", "x")):
            with self.subTest(data=data):
                self.setUp()
                self.one(data, "decls")

    def test_a_value_that_is_not_eight_non_negative_ints(self):
        for value in (R[:7], R + [1], [], R[:7] + [-1], R[:7] + [True], R[:7] + [False], R[:7] + [1.0],
                      R[:7] + ["1"], R[:7] + [None], R[:7] + [[1]], None, "12345678", {str(i): i for i in range(8)}, 8):
            with self.subTest(value=value):
                self.setUp()
                self.one(ilean("New.Bad", {"fine": R, "wrong": value}), "'wrong'")

    def test_a_name_that_is_not_valid_text(self):
        self.one(b'{"version":5,"module":"New.Bad","decls":{"a\\ud800":[1,1,1,1,1,1,1,1]}}', "text")

    def test_a_duplicate_key_in_any_object(self):
        eight = b"[1,1,1,1,1,1,1,1]"
        head = b'{"version":5,"module":"New.Bad",'
        for data, key in ((head + b'"decls":{"twice":' + eight + b',"twice":' + eight + b"}}", "'twice'"),
                          (head + b'"decls":{},"decls":{}}', "'decls'"),
                          (b'{"version":4,"version":5,"module":"New.Bad","decls":{}}', "'version'"),
                          (head + b'"decls":{},"references":{"x":[{"k":1,"k":1}]}}', "'k'")):
            with self.subTest(data=data):
                self.setUp()
                self.good()
                self.put("New/Bad.ilean", data)
                lines = self.refused(("New/Bad.ilean", key))
                self.assertIn("duplicate", lines[0])

    def test_two_files_giving_one_module_name(self):
        self.put("A/B.ilean", ilean("A.B", {"x": R}))
        self.put("A.B.ilean", ilean("A.B", {"y": R}))
        lines = self.refused(("A/B.ilean", "A.B.ilean"))
        self.assertIn("module", lines[0])

    def test_a_file_that_cannot_be_read(self):
        self.good()
        path = self.put("Locked.ilean", ilean("Locked", {}))
        os.chmod(path, 0)
        self.addCleanup(os.chmod, path, 0o600)
        if os.access(path, os.R_OK):
            self.skipTest("this user reads a file with mode 0")
        rc, o, e = self.build()
        self.assertEqual(rc, 1)
        self.assertEqual(len(e.splitlines()), 1, e)
        self.assertTrue(e.startswith("Locked.ilean: "), e)
        self.assertEqual(os.listdir(self.where), [])

    def test_a_folder_that_cannot_be_listed_is_not_skipped(self):
        self.good()
        self.put("shut/In.ilean", ilean("shut.In", {}))
        path = os.path.join(self.lib, "shut")
        os.chmod(path, 0)
        self.addCleanup(os.chmod, path, 0o700)
        if os.access(path, os.R_OK):
            self.skipTest("this user lists a folder with mode 0")
        rc, o, e = self.build()
        self.assertEqual(rc, 1)
        self.assertEqual(len(e.splitlines()), 1, e)
        self.assertTrue(e.startswith("shut: "), e)
        self.assertEqual(os.listdir(self.where), [])


class NotAFile(Cells):
    def test_a_symlink_with_the_name(self):
        outside = os.path.join(self.base, "outside")
        self.put("T.ilean", ilean("L", {}), outside)
        for target in (os.path.join(outside, "T.ilean"), outside, os.path.join(self.base, "nothing")):
            with self.subTest(target=target):
                self.good()
                link = os.path.join(self.lib, "L.ilean")
                os.symlink(target, link)
                self.refused(("L.ilean", "symlink"))
                os.remove(link)
                os.remove(self.out)

    def test_a_named_pipe_with_the_name_is_refused_and_not_read(self):
        if not hasattr(os, "mkfifo"):
            self.skipTest("this system has no os.mkfifo")
        self.good()
        os.mkfifo(os.path.join(self.lib, "P.ilean"))      # reading it would wait for a writer that never comes
        self.refused(("P.ilean", "not a regular file"))

    def test_a_folder_with_the_name(self):
        self.good()
        os.mkdir(os.path.join(self.lib, "D.ilean"))
        self.refused(("D.ilean", "not a regular file"))

    def test_a_linked_folder_is_refused_not_skipped(self):
        outside = os.path.join(self.base, "outside")
        self.put("In.ilean", ilean("linked.In", {}), outside)
        self.good()
        os.makedirs(os.path.join(self.lib, "deep"))
        os.symlink(outside, os.path.join(self.lib, "deep", "linked"))
        self.refused(("deep/linked", "linked folder"))

    def test_a_linked_folder_alone_is_named(self):
        outside = os.path.join(self.base, "outside")
        os.mkdir(outside)
        os.symlink(outside, os.path.join(self.lib, "linked"))
        self.refused(("linked", "linked folder"))


class Report(Cells):
    def test_all_faults_of_a_run_are_reported_in_order(self):
        self.good()
        self.put("z.ilean", b"{")
        self.put("M/two.ilean", ilean("M.other", {"q": [1], "p": [2]}, 4))
        os.symlink("Good.ilean", os.path.join(self.lib, "a.ilean"))
        lines = self.refused(("M/two.ilean", "'p'"), ("M/two.ilean", "'q'"), ("M/two.ilean", "module"),
                             ("M/two.ilean", "version"), ("a.ilean", "symlink"), ("z.ilean", "JSON"))
        self.assertEqual(lines, sorted(lines))

    def test_a_file_name_with_a_newline_stays_on_one_line(self):
        self.good()
        self.put("a\nb.ilean", b"{")
        self.refused(("a\\nb.ilean", "JSON"))

    def test_a_file_name_that_is_not_utf8_is_refused_without_a_crash(self):
        self.good()
        try:
            with open(os.path.join(os.fsencode(self.lib), b"x\xff.ilean"), "wb") as f:
                f.write(b'{"version":5,"module":"x\\udcff","decls":{}}')
        except OSError as error:
            self.skipTest("this system refuses the name: %s" % error)
        self.refused(("x\\udcff.ilean", "text"))


class Arguments(Cells):
    def nothing_written(self, want_rc, *args):
        rc, o, e = self.run_script(*args)
        self.assertEqual(rc, want_rc, e)
        self.assertNotIn("Traceback", e)
        self.assertNotEqual(e, "")
        self.assertEqual(os.listdir(self.where), [])
        return e

    def test_no_ilean_file_found(self):
        self.put("Good.olean", b"x")
        e = self.nothing_written(1, "--ilean-dir", self.lib, "--out", self.out)
        self.assertIn("no .ilean file", e)

    def test_a_folder_that_is_not_there_or_is_a_file(self):
        path = self.put("f.ilean", ilean("f", {}))
        for given in (os.path.join(self.base, "nothing"), path, ""):
            with self.subTest(given=given):
                self.nothing_written(2, "--ilean-dir", given, "--out", self.out)

    def test_usage_errors(self):
        self.good()
        for args in ((), ("--ilean-dir", self.lib), ("--out", self.out), ("--ilean", self.lib, "--out", self.out),
                     ("--ilean-dir", self.lib, "--out", self.out, "extra")):
            with self.subTest(args=args):
                self.nothing_written(2, *args)

    def test_an_output_under_the_folder_is_refused(self):
        self.good()
        os.mkdir(os.path.join(self.lib, "sub"))
        link = os.path.join(self.base, "way-in")
        os.symlink(os.path.join(self.lib, "sub"), link)
        before = snapshot(self.lib)
        for out in (os.path.join(self.lib, "decls.json"), os.path.join(self.lib, "sub", "decls.json"),
                    os.path.join(link, "decls.json"), os.path.join(self.lib, "Good.ilean")):
            with self.subTest(out=out):
                self.nothing_written(2, "--ilean-dir", self.lib, "--out", out)
                self.assertEqual(snapshot(self.lib), before)

    def test_an_output_under_the_real_folder_is_refused_when_the_folder_is_given_as_a_link(self):
        self.good()
        os.mkdir(os.path.join(self.lib, "sub"))
        link = os.path.join(self.base, "liblink")
        os.symlink(self.lib, link)
        before = snapshot(self.lib)
        for out in (os.path.join(self.lib, "decls.json"), os.path.join(self.lib, "sub", "decls.json")):
            with self.subTest(out=out):
                e = self.nothing_written(2, "--ilean-dir", link, "--out", out)
                self.assertIn("inside --ilean-dir", e)
                self.assertEqual(snapshot(self.lib), before)

    def test_an_output_in_a_sibling_folder_whose_name_starts_with_the_folder_name_is_accepted(self):
        self.good()
        sibling = self.lib + "-out"
        os.mkdir(sibling)
        rc, o, e = self.run_script("--ilean-dir", self.lib, "--out", os.path.join(sibling, "decls.json"))
        self.assertEqual((rc, e), (0, ""))
        self.assertEqual(os.listdir(sibling), ["decls.json"])

    def test_an_output_that_names_no_file(self):
        self.good()
        for out in ("x/", ".", ""):
            with self.subTest(out=out):
                rc, o, e = self.run_script("--ilean-dir", self.lib, "--out", out, cwd=self.where)
                self.assertEqual(rc, 2, e)
                self.assertIn("does not name a file", e)
                self.assertNotIn("Traceback", e)
                self.assertEqual(os.listdir(self.where), [])

    def test_an_output_that_cannot_be_written(self):
        self.good()
        taken = os.path.join(self.where, "taken")
        os.mkdir(taken)
        for out in (taken, os.path.join(self.where, "no-such-folder", "decls.json")):
            with self.subTest(out=out):
                rc, o, e = self.run_script("--ilean-dir", self.lib, "--out", out)
                self.assertEqual(rc, 1, e)
                self.assertNotIn("Traceback", e)
                self.assertEqual(os.listdir(self.where), ["taken"])
                self.assertEqual(os.listdir(taken), [])


class Atomic(Cells):
    def test_a_failure_at_any_step_of_the_write_leaves_the_old_file_and_no_temporary_file(self):
        self.good()
        self.put("decls.json", OLD_OUT, self.where)
        module = load(SCRIPT, "make_decls_atomic")
        for name, error in (("replace", OSError("no")), ("replace", KeyboardInterrupt()), ("fsync", OSError("no")),
                            ("chmod", OSError("no"))):
            with self.subTest(name=name, error=error):
                err = io.StringIO()
                with mock.patch.object(module.os, name, side_effect=error) as patched, contextlib.redirect_stderr(err):
                    if isinstance(error, KeyboardInterrupt):
                        with self.assertRaises(KeyboardInterrupt):
                            module.main(["--ilean-dir", self.lib, "--out", self.out])
                    else:
                        self.assertEqual(module.main(["--ilean-dir", self.lib, "--out", self.out]), 1)
                self.assertTrue(patched.called)
                self.assertEqual(snapshot(self.where), {self.out: ("file", OLD_OUT)})

    def test_the_temporary_file_is_made_in_the_target_folder(self):
        self.good()
        module = load(SCRIPT, "make_decls_where")
        seen = []
        real = os.replace

        def look(src, dst):
            seen.append((os.path.dirname(os.path.realpath(src)), os.path.realpath(dst)))
            real(src, dst)

        with mock.patch.object(module.os, "replace", side_effect=look), contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(module.main(["--ilean-dir", self.lib, "--out", self.out]), 0)
        self.assertEqual(seen, [(os.path.realpath(self.where), os.path.realpath(self.out))])


class Floor(unittest.TestCase):
    def test_the_script_keeps_the_python_floor(self):
        floor = load(FLOOR, "floor_for_decls")
        folder = os.path.dirname(os.path.abspath(SCRIPT))
        self.assertIsNone(floor.guard_problem(folder, "make_decls.py"))
        base = tempfile.mkdtemp(prefix="decls-floor-")
        self.addCleanup(shutil.rmtree, base)
        for case in (floor.case_refuse, floor.case_order, floor.case_pass):
            with self.subTest(case=case.__name__):
                self.assertEqual([p for p in case(folder, base) if p.startswith("make_decls.py:")], [])


class Committed(unittest.TestCase):
    def committed(self):
        with open(COMMITTED, "rb") as f:
            return f.read()

    def test_the_committed_file(self):
        data = self.committed()
        value = json.loads(data.decode("utf-8"))
        self.assertIs(type(value), dict)
        self.assertEqual(len(value), 803)
        self.assertEqual(sum(len(decls) for decls in value.values()), 23833)
        wrong = [(module, name) for module, decls in value.items() for name, v in decls.items()
                 if not (type(v) is list and len(v) == 8 and all(type(i) is int and i >= 0 for i in v))]
        self.assertEqual(wrong, [])
        self.assertTrue(all(type(decls) is dict for decls in value.values()))
        self.assertTrue(load(SCRIPT, "make_decls_committed").serialise(value) == data,
                        "re-serialising the committed file gives other bytes")

    def test_the_script_over_a_real_build_gives_the_committed_bytes(self):
        folder = os.environ.get("ILEAN_DIR")
        if not folder:
            self.skipTest("ILEAN_DIR is not set (a build's lib/lean folder)")
        base = tempfile.mkdtemp(prefix="decls-real-")
        self.addCleanup(shutil.rmtree, base)
        out = os.path.join(base, "decls.json")
        p = subprocess.run([sys.executable, "-I", "-B", SCRIPT, "--ilean-dir", folder, "--out", out],
                           stdin=subprocess.DEVNULL, capture_output=True)
        self.assertEqual((p.returncode, p.stderr), (0, b""))
        with open(out, "rb") as f:
            made = f.read()
        self.assertTrue(made == self.committed(), "the output over ILEAN_DIR differs from the committed file")


if __name__ == "__main__":
    unittest.main()
