"""Cells for the pinned inputs of the Galaxy build (docs/LAYOUT.md, rule 5). They need only python3.

    python3 -I -B tools/galaxy/test/test_pins.py -v

This is the check that compares every file under data/galaxy/ with its line in data/galaxy/PROVENANCE.md. The files
under edges/ have their lines in data/galaxy/edges.sha256 (sha256sum format, sorted by name in C order), and the
`edges/` line of the table carries the sha256 of that list.

CI does not run it: the reviewer does (docs/LAYOUT.md, rule 3).
"""
import hashlib
import os
import re
import shutil
import stat
import tempfile
import unittest

HERE = os.path.dirname(os.path.realpath(__file__))
REAL = os.path.join(HERE, "..", "..", "..", "data", "galaxy")


TABLE = "PROVENANCE.md"
LIST_NAME = "edges.sha256"
EDGES = "edges/"
NO_LINE_NEEDED = (TABLE, "pins.json")       # at the top of the folder only
HEADER_ROWS = ("| File | What it is | Made by, from what | sha256 |", "|---|---|---|---|")
HEX = "[0-9a-f]{64}"


def read_bytes(folder, name):
    with open(os.path.join(folder, name), "rb") as f:
        return f.read()


def walk(folder, out):
    """The regular files under `folder` as names with `/`. A link or anything else is a problem and is never read."""
    files = set()

    def stop(error):
        raise error

    if os.path.isdir(folder):
        for top, dirs, names in os.walk(folder, onerror=stop):      # does not go into linked folders
            for n in dirs + names:
                path = os.path.join(top, n)
                name = os.path.relpath(path, folder).replace(os.sep, "/")
                mode = os.lstat(path).st_mode
                if stat.S_ISLNK(mode):
                    out.append("%s: a symlink" % name)
                elif stat.S_ISREG(mode):
                    files.add(name)
                elif not stat.S_ISDIR(mode):
                    out.append("%s: not a regular file" % name)
                elif not os.listdir(path):
                    out.append("%s: an empty folder (no line can cover it)" % name)
    return files


def plain(name):
    return "\\" not in name and all(part not in ("", ".", "..") for part in name.split("/"))


def table_lines(text, out):
    """{name: pinned sha256, or None where the line's sha256 is refused} from the table of PROVENANCE.md."""
    pins = {}
    for number, line in enumerate(text.split("\n"), 1):
        line = line.strip()
        at = "%s line %d" % (TABLE, number)
        if re.match(r"`[^`|]+`\s*\|", line):          # a row to a Markdown reader, so it may not be passed over
            out.append("%s: a table row without its leading |: %r" % (at, line))
        if not line.startswith("|") or line in HEADER_ROWS:
            continue
        cells = [c.strip() for c in line.split("|")[1:-1]]
        named = re.fullmatch("`([^`]+)`", cells[0]) if len(cells) == 4 and line.endswith("|") else None
        if not named:
            out.append("%s: not a table line of the form | `name` | what | made by | `sha256` |: %r" % (at, line))
            continue
        name = named.group(1)
        if name != EDGES and not plain(name):
            out.append("%s: not a plain file name inside the folder: %r" % (at, name))
        elif name == LIST_NAME or (name != EDGES and name.startswith(EDGES)):
            out.append("%s: %s is pinned through the `edges/` line, it takes no line of its own" % (at, name))
        elif name in pins:
            out.append("%s: a second line for %s" % (at, name))
        else:
            digest = re.fullmatch("`(%s)`" % HEX, cells[3])
            if not digest:
                out.append("%s: the sha256 of %s is not 64 lower-case hex digits in backticks: %r" % (at, name, cells[3]))
            elif len(re.findall("`%s`" % HEX, line)) > 1:
                out.append("%s: the line of %s carries more than one sha256" % (at, name))
            pins[name] = digest.group(1) if digest else None
    return pins


def list_lines(text, out):
    """{`edges/<name>`: pinned sha256} from edges.sha256."""
    pins = {}
    lines = text.split("\n")
    if lines[-1] == "":
        lines.pop()
    else:
        out.append("%s: the last line has no newline" % LIST_NAME)
    before = None
    for number, line in enumerate(lines, 1):
        at = "%s line %d" % (LIST_NAME, number)
        parts = re.fullmatch("(%s)  ([^\x00-\x1f]+)" % HEX, line)
        if not parts:
            out.append("%s: malformed: %r" % (at, line))
            continue
        digest, name = parts.groups()
        if "/" in name or not plain(name):
            out.append("%s: not a plain file name inside edges/: %r" % (at, name))
        elif EDGES + name in pins:
            out.append("%s: a second line for %s" % (at, name))
        else:
            if before is not None and name < before:      # code point order is C order of the UTF-8 bytes
                out.append("%s: %s is out of order (sorted by name in C order)" % (at, name))
            before = name
            pins[EDGES + name] = digest
    return pins


def compare(folder, files, name, pinned, where, out):
    if name not in files:
        out.append("%s: has a line in %s but the file is missing" % (name, where))
    elif pinned is not None:
        found = sha(read_bytes(folder, name))
        if found != pinned:
            out.append("%s: sha256 differs: pinned %s, found %s" % (name, pinned, found))


def problems(folder):
    """Every reason why `folder` does not match its pins, one string each; an empty list means it passes."""
    folder = folder.rstrip(os.sep) or os.sep       # with a trailing separator a link would not look like one
    if os.path.islink(folder):
        return ["%s: the folder itself is a symlink" % folder]
    out = []
    files = walk(folder, out)
    if TABLE not in files:
        return out + ["%s: missing" % TABLE]
    pins = table_lines(read_bytes(folder, TABLE).decode("utf-8"), out)
    if not pins:
        return out + ["%s: no table line found" % TABLE]
    if EDGES in pins:
        if LIST_NAME not in files:
            out.append("%s: has a line in %s (`edges/`) but the file is missing" % (LIST_NAME, TABLE))
        else:
            compare(folder, files, LIST_NAME, pins[EDGES], TABLE, out)
    elif LIST_NAME in files:
        out.append("%s: no line in %s (the `edges/` line pins it)" % (LIST_NAME, TABLE))
    entries = {}
    if LIST_NAME in files:
        entries = list_lines(read_bytes(folder, LIST_NAME).decode("utf-8"), out)
    for name, pinned in sorted(pins.items()):
        if name != EDGES:
            compare(folder, files, name, pinned, TABLE, out)
    for name, pinned in sorted(entries.items()):
        compare(folder, files, name, pinned, LIST_NAME, out)
    for name in sorted(files):
        if name.startswith(EDGES):
            if name not in entries:
                out.append("%s: no line in %s" % (name, LIST_NAME))
        elif name not in pins and name != LIST_NAME and name not in NO_LINE_NEEDED:
            out.append("%s: no line in %s" % (name, TABLE))
    return out


HEAD = "# Pinned inputs\n\nWords before the table.\n\n| File | What it is | Made by, from what | sha256 |\n|---|---|---|---|\n"
ZEROS = "0" * 64


def sha(data):
    return hashlib.sha256(data).hexdigest()


def row(name, digest):
    return "| `%s` | what | who, from what | `%s` |\n" % (name, digest)


def entry(name, data):
    return "%s  %s\n" % (sha(data), name)


A = b"<p>a</p>\n"
B = b"edge block b\n"
C = b"edge block c\n"
LIST = entry("b.txt", B) + entry("c.txt", C)
ROW_A = row("a.html", sha(A))
ROW_E = row("edges/", sha(LIST.encode()))


class Cells(unittest.TestCase):
    def folder(self):
        """A small folder that passes: one file with its own line, two under edges/."""
        d = tempfile.mkdtemp(prefix="pins-")
        self.addCleanup(shutil.rmtree, d)
        os.mkdir(os.path.join(d, "edges"))
        self.put(d, "a.html", A)
        self.put(d, "edges/b.txt", B)
        self.put(d, "edges/c.txt", C)
        self.put(d, "edges.sha256", LIST.encode())
        self.table(d, ROW_A, ROW_E)
        self.assertEqual(problems(d), [])      # the control of every cell
        return d

    def put(self, d, name, data):
        with open(os.path.join(d, name), "wb") as f:
            f.write(data)

    def table(self, d, *rows):
        self.put(d, "PROVENANCE.md", (HEAD + "".join(rows)).encode())

    def relist(self, d, text):
        """Write edges.sha256 and re-pin it, so that only what is wrong INSIDE the list is left to refuse."""
        self.put(d, "edges.sha256", text.encode())
        self.table(d, ROW_A, row("edges/", sha(text.encode())))


class Control(unittest.TestCase):
    def test_the_committed_folder_passes(self):
        self.assertEqual(problems(REAL), [])


class Passes(Cells):
    def test_the_small_folder_passes(self):
        self.folder()

    def test_pins_json_needs_no_line(self):
        d = self.folder()
        self.put(d, "pins.json", b"{}\n")
        self.assertEqual(problems(d), [])


class Different(Cells):
    def test_a_changed_file_is_refused_naming_it_and_both_values(self):
        d = self.folder()
        self.put(d, "a.html", A + b"\n")
        self.assertEqual(problems(d), ["a.html: sha256 differs: pinned %s, found %s" % (sha(A), sha(A + b"\n"))])

    def test_a_changed_file_under_edges_is_refused_naming_it_and_both_values(self):
        d = self.folder()
        self.put(d, "edges/c.txt", b"other\n")
        self.assertEqual(problems(d), ["edges/c.txt: sha256 differs: pinned %s, found %s" % (sha(C), sha(b"other\n"))])

    def test_a_list_that_is_not_the_pinned_list_is_refused_even_when_it_agrees_with_the_files(self):
        d = self.folder()
        changed = entry("b.txt", B) + entry("c.txt", b"other\n")
        self.put(d, "edges/c.txt", b"other\n")
        self.put(d, "edges.sha256", changed.encode())
        self.assertEqual(problems(d), ["edges.sha256: sha256 differs: pinned %s, found %s"
                                       % (sha(LIST.encode()), sha(changed.encode()))])


class Uncovered(Cells):
    def test_a_file_with_no_line_is_refused(self):
        for name in ("extra.json", ".hidden", "sub/deep.txt", "sub/pins.json", "sub/PROVENANCE.md"):
            with self.subTest(name=name):
                d = self.folder()
                os.makedirs(os.path.dirname(os.path.join(d, name)), exist_ok=True)
                self.put(d, name, b"x\n")
                self.assertEqual(problems(d), ["%s: no line in PROVENANCE.md" % name])

    def test_an_empty_folder_is_refused(self):
        for name in ("empty", ".hidden", "edges/empty", "sub/deeper"):
            with self.subTest(name=name):
                d = self.folder()
                os.makedirs(os.path.join(d, name))
                self.assertEqual(problems(d), ["%s: an empty folder (no line can cover it)" % name])

    def test_a_file_under_edges_with_no_entry_is_refused(self):
        for name in ("edges/d.txt", "edges/pins.json", "edges/sub/b.txt"):
            with self.subTest(name=name):
                d = self.folder()
                os.makedirs(os.path.dirname(os.path.join(d, name)), exist_ok=True)
                self.put(d, name, B)
                self.assertEqual(problems(d), ["%s: no line in edges.sha256" % name])

    def test_a_line_whose_file_is_missing_is_refused(self):
        d = self.folder()
        os.remove(os.path.join(d, "a.html"))
        self.assertEqual(problems(d), ["a.html: has a line in PROVENANCE.md but the file is missing"])

    def test_an_entry_whose_file_is_missing_is_refused(self):
        d = self.folder()
        os.remove(os.path.join(d, "edges", "c.txt"))
        self.assertEqual(problems(d), ["edges/c.txt: has a line in edges.sha256 but the file is missing"])

    def test_the_list_without_the_edges_line_is_refused(self):
        d = self.folder()
        self.table(d, ROW_A)
        self.assertEqual(problems(d), ["edges.sha256: no line in PROVENANCE.md (the `edges/` line pins it)"])

    def test_the_edges_line_without_the_list_is_refused(self):
        d = self.folder()
        os.remove(os.path.join(d, "edges.sha256"))
        self.assertEqual(problems(d), ["edges.sha256: has a line in PROVENANCE.md (`edges/`) but the file is missing",
                                       "edges/b.txt: no line in edges.sha256",
                                       "edges/c.txt: no line in edges.sha256"])


class BadTable(Cells):
    def test_a_sha_that_is_not_64_lower_case_hex_is_refused(self):
        for bad in ("`%s`" % sha(A).upper(), "`%s`" % sha(A)[:63], "`%s0`" % sha(A), "`%s`" % ("g" * 64), sha(A), "``", ""):
            with self.subTest(bad=bad):
                d = self.folder()
                self.table(d, "| `a.html` | what | who | %s |\n" % bad, ROW_E)
                self.assertEqual(problems(d), ["PROVENANCE.md line 7: the sha256 of a.html is not 64 lower-case hex "
                                               "digits in backticks: %r" % bad])

    def test_a_line_with_a_second_sha_in_another_cell_is_refused(self):
        for second in (sha(A), ZEROS):
            with self.subTest(second=second):
                d = self.folder()
                self.table(d, "| `a.html` | what | was `%s` | `%s` |\n" % (second, sha(A)), ROW_E)
                self.assertEqual(problems(d), ["PROVENANCE.md line 7: the line of a.html carries more than one sha256"])

    def test_a_second_line_for_one_file_is_refused(self):
        for second in (ROW_A, row("a.html", ZEROS)):
            with self.subTest(second=second):
                d = self.folder()
                self.table(d, ROW_A, ROW_E, second)
                self.assertEqual(problems(d), ["PROVENANCE.md line 9: a second line for a.html"])

    def test_a_name_that_escapes_the_folder_is_refused(self):
        for name in ("../a.html", "/etc/hostname", "sub/../a.html", "./a.html", "sub//a", "..", "a\\b", "sub/"):
            with self.subTest(name=name):
                d = self.folder()
                self.table(d, ROW_A, ROW_E, row(name, ZEROS))
                self.assertEqual(problems(d), ["PROVENANCE.md line 9: not a plain file name inside the folder: %r" % name])

    def test_a_table_line_may_not_name_the_list_or_a_file_it_covers(self):
        for name, data in (("edges.sha256", LIST.encode()), ("edges/b.txt", B)):
            with self.subTest(name=name):
                d = self.folder()
                self.table(d, ROW_A, ROW_E, row(name, sha(data)))
                self.assertEqual(problems(d), ["PROVENANCE.md line 9: %s is pinned through the `edges/` line, it takes "
                                               "no line of its own" % name])

    def test_a_table_row_of_another_shape_is_refused_not_skipped(self):
        for bad in ("| a.html | what | who | `%s` |" % ZEROS, "| `x` | what | `%s` |" % ZEROS,
                    "| `x` | what | who | more | `%s` |" % ZEROS, "| `x` | what | who | `%s`" % ZEROS):
            with self.subTest(bad=bad):
                d = self.folder()
                self.table(d, ROW_A, ROW_E, bad + "\n")
                self.assertEqual(problems(d), ["PROVENANCE.md line 9: not a table line of the form "
                                               "| `name` | what | made by | `sha256` |: %r" % bad])


class RowsWithoutALeadingPipe(Cells):
    def test_a_table_row_without_its_leading_pipe_is_refused_not_skipped(self):
        for bad in ("`a.html` | what | who | `%s` |" % ZEROS, "`new.json` | what | who | `%s`" % ZEROS,
                    "`x`|y", "  `edges/` | what"):
            with self.subTest(bad=bad):
                d = self.folder()
                self.table(d, ROW_A, ROW_E, bad + "\n")
                self.assertEqual(problems(d), ["PROVENANCE.md line 9: a table row without its leading |: %r" % bad.strip()])

    def test_prose_that_names_files_in_backticks_passes(self):
        for prose in ("`pins.json`, when it exists, needs no line.", "`a.html` is one file; `b | c` is another.",
                      "Run `x` | then read.", "`a` or `b` | both"):
            with self.subTest(prose=prose):
                d = self.folder()
                self.table(d, ROW_A, ROW_E, "\n" + prose + "\n")
                self.assertEqual(problems(d), [])


class NoTable(Cells):
    def test_a_provenance_with_no_table_line_is_refused(self):
        for text in ("", "# Pinned inputs\n\nNothing here.\n", HEAD):
            with self.subTest(text=text):
                d = self.folder()
                shutil.rmtree(os.path.join(d, "edges"))
                os.remove(os.path.join(d, "edges.sha256"))
                os.remove(os.path.join(d, "a.html"))
                self.put(d, "PROVENANCE.md", text.encode())     # nothing else is left to refuse
                self.assertEqual(problems(d), ["PROVENANCE.md: no table line found"])

    def test_a_missing_provenance_is_refused(self):
        d = tempfile.mkdtemp(prefix="pins-")
        self.addCleanup(shutil.rmtree, d)
        self.assertEqual(problems(d), ["PROVENANCE.md: missing"])


class BadList(Cells):
    def test_a_malformed_entry_is_refused(self):
        for bad in ("", "# note", "%s b.txt" % ZEROS, "%s *d.txt" % ZEROS, "%s  d.txt" % ZEROS.replace("0", "A"),
                    "%s  d.txt" % ZEROS[:63], "%s  " % ZEROS, "%s  d.txt\r" % ZEROS):
            with self.subTest(bad=bad):
                d = self.folder()
                self.relist(d, LIST + bad + "\n")
                self.assertEqual(problems(d), ["edges.sha256 line 3: malformed: %r" % bad])

    def test_a_last_line_without_a_newline_is_refused(self):
        d = self.folder()
        self.relist(d, LIST[:-1])
        self.assertEqual(problems(d), ["edges.sha256: the last line has no newline"])

    def test_a_second_entry_for_one_file_is_refused(self):
        for second in (entry("c.txt", C), entry("c.txt", B)):
            with self.subTest(second=second):
                d = self.folder()
                self.relist(d, LIST + second)
                self.assertEqual(problems(d), ["edges.sha256 line 3: a second line for c.txt"])

    def test_an_entry_name_that_escapes_the_folder_is_refused(self):
        for name in ("../a.html", "/etc/hostname", "sub/d.txt", "..", ".", "d\\e"):
            with self.subTest(name=name):
                d = self.folder()
                self.relist(d, LIST + "%s  %s\n" % (ZEROS, name))
                self.assertEqual(problems(d), ["edges.sha256 line 3: not a plain file name inside edges/: %r" % name])

    def test_entries_out_of_c_order_are_refused(self):
        d = self.folder()
        self.relist(d, entry("c.txt", C) + entry("b.txt", B))
        self.assertEqual(problems(d), ["edges.sha256 line 2: b.txt is out of order (sorted by name in C order)"])

    def test_c_order_puts_capitals_first(self):
        d = self.folder()
        self.put(d, "edges/Z.txt", B)
        self.relist(d, entry("Z.txt", B) + LIST)
        self.assertEqual(problems(d), [])


class NotAFile(Cells):
    def pipe(self, path):
        if not hasattr(os, "mkfifo"):
            self.skipTest("this system has no os.mkfifo")
        try:
            os.mkfifo(path)
        except OSError as error:
            self.skipTest("cannot make a named pipe here: %s" % error)

    def test_a_named_pipe_is_refused(self):
        for name in ("pipe", "edges/pipe"):
            with self.subTest(name=name):
                d = self.folder()
                self.pipe(os.path.join(d, name))
                self.assertEqual(problems(d), ["%s: not a regular file" % name])

    def test_a_pinned_file_replaced_by_a_named_pipe_is_refused_and_not_read(self):
        d = self.folder()
        os.remove(os.path.join(d, "a.html"))
        self.pipe(os.path.join(d, "a.html"))      # reading it would wait for a writer that never comes
        self.assertEqual(problems(d), ["a.html: not a regular file",
                                       "a.html: has a line in PROVENANCE.md but the file is missing"])


class Links(Cells):
    def test_a_folder_that_is_itself_a_symlink_is_refused(self):
        d = self.folder()
        outside = tempfile.mkdtemp(prefix="pins-link-")
        self.addCleanup(shutil.rmtree, outside)
        link = os.path.join(outside, "galaxy")
        os.symlink(d, link)                       # it leads to a folder that passes
        for given in (link, link + os.sep):
            with self.subTest(given=given):
                self.assertEqual(problems(given), ["%s: the folder itself is a symlink" % link])

    def test_a_symlink_is_refused(self):
        cases = (("link", "a.html"),             # to a file beside it
                 ("edges/link", "b.txt"),
                 ("dirlink", "edges"),           # to a folder
                 ("dangling", "no-such-file"))
        for name, target in cases:
            with self.subTest(name=name):
                d = self.folder()
                os.symlink(target, os.path.join(d, name))
                self.assertEqual(problems(d), ["%s: a symlink" % name])

    def test_a_pinned_file_replaced_by_a_symlink_to_the_same_bytes_is_refused(self):
        for name, data, where in (("a.html", A, "PROVENANCE.md"), ("edges/b.txt", B, "edges.sha256")):
            with self.subTest(name=name):
                d = self.folder()
                outside = tempfile.mkdtemp(prefix="pins-out-")
                self.addCleanup(shutil.rmtree, outside)
                self.put(outside, "same", data)
                os.remove(os.path.join(d, name))
                os.symlink(os.path.join(outside, "same"), os.path.join(d, name))
                self.assertEqual(problems(d), ["%s: a symlink" % name,
                                               "%s: has a line in %s but the file is missing" % (name, where)])


if __name__ == "__main__":
    unittest.main()
