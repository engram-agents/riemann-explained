"""Cells for the module names of the Galaxy's Python steps: no two folders that a script puts on sys.path hold a module
with the same file name. They need only python3.

    python3 -I -B tools/galaxy/test/test_module_names.py -v

Why: the steps import each other by bare name (`import make`, `from add_read import key`), and the modules live in
several folders (tools/galaxy/, viewer/read/, viewer/home/, viewer/sky/). Each script puts the folders it needs on
sys.path, so a module name that two of those folders both hold would be resolved by the ORDER of the inserts, silently.
These cells read every sys.path line of the Python files under tools/galaxy/ and viewer/ and refuse a name held twice.

The folders are read from the scripts' own lines: `sys.path.insert(i, <expr>)`, `sys.path.append(<expr>)` and
`sys.path[:0] = [<expr>, ...]`, where <expr> is made of os.path calls on names the file sets at its top level
(HERE, ROOT, TOOLS, __file__). A line whose folder cannot be read that way is refused: write it so it can.

MODULE_NAMES_ROOT names another top folder to read instead of this repository's (the plants of the cells use it).
"""
import ast
import os
import shutil
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.realpath(__file__))
REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
SKIP = {"node_modules", "fixtures", "__pycache__", ".git"}
# the folders the build's scripts need on the path; a scan that finds fewer has stopped reading the scripts
SCANNED = ("tools/galaxy", "viewer")      # the Galaxy's own folders; the other tools/ scripts are not part of its build
NEEDED = ("tools/galaxy", "viewer/read", "viewer/home", "viewer/sky")


def python_files(root):
    out = []
    for top in SCANNED:
        for here, dirs, names in os.walk(os.path.join(root, top)):
            dirs[:] = sorted(d for d in dirs if d not in SKIP)
            out += [os.path.join(here, n) for n in sorted(names) if n.endswith(".py")]
    return out


def path_lines(tree):
    """[(line, expression node)] for every folder expression a sys.path insert, append or slice assignment gives."""
    def is_path(node):
        return isinstance(node, ast.Attribute) and node.attr == "path" and isinstance(node.value, ast.Name) and node.value.id == "sys"
    found = []
    for node in ast.walk(tree):
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute) and is_path(node.func.value):
            if node.func.attr == "insert" and len(node.args) == 2:
                found.append((node.lineno, node.args[1]))
            elif node.func.attr == "append" and len(node.args) == 1:
                found.append((node.lineno, node.args[0]))
            elif node.func.attr in ("insert", "append", "extend"):
                found.append((node.lineno, None))
        elif isinstance(node, ast.Assign):
            for t in node.targets:
                if isinstance(t, ast.Subscript) and is_path(t.value):
                    elts = node.value.elts if isinstance(node.value, (ast.List, ast.Tuple)) else None
                    found += [(node.lineno, e) for e in elts] if elts is not None else [(node.lineno, None)]
    return found


def inserted_folders(root):
    """({real folder: [file:line, ...]}, [problems]) over the Python files under root/tools/galaxy and root/viewer."""
    folders, problems = {}, []
    for path in python_files(root):
        with open(path, encoding="utf-8") as f:
            tree = ast.parse(f.read(), path)
        lines = path_lines(tree)
        if not lines:
            continue
        env = {"os": os, "sys": sys, "__file__": path}
        for stmt in tree.body:      # the names the file sets at its top level, in order, where they can be evaluated
            if isinstance(stmt, ast.Assign) and len(stmt.targets) == 1 and isinstance(stmt.targets[0], ast.Name):
                try:
                    env[stmt.targets[0].id] = eval(compile(ast.Expression(stmt.value), path, "eval"), {"__builtins__": {}}, env)
                except Exception:
                    pass
        where = os.path.relpath(path, root).replace(os.sep, "/")
        for line, expr in lines:
            try:
                if expr is None:
                    raise ValueError("not a form this check reads")
                folder = eval(compile(ast.Expression(expr), path, "eval"), {"__builtins__": {}}, env)
                if not isinstance(folder, str):
                    raise ValueError("not a string")
            except Exception as e:
                problems.append("%s:%d: the folder this sys.path line adds cannot be read (%s)" % (where, line, e))
                continue
            real = os.path.realpath(folder)
            folders.setdefault(real, []).append("%s:%d" % (where, line))
    return folders, problems


def shadows(folders):
    """{file name: [folders that hold it]} for each .py file name held by two or more of the folders."""
    held = {}
    for folder in sorted(folders):
        if os.path.isdir(folder):
            for n in os.listdir(folder):
                if n.endswith(".py"):
                    held.setdefault(n, []).append(folder)
    return {n: fs for n, fs in held.items() if len(fs) > 1}


def copy_of(root, into):
    """A copy of the Python files under root/tools/galaxy and root/viewer, in the same layout."""
    for path in python_files(root):
        dest = os.path.join(into, os.path.relpath(path, root))
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        shutil.copy(path, dest)
    return into


class ModuleNames(unittest.TestCase):
    """The tree under test: this repository, or MODULE_NAMES_ROOT."""
    ROOT = os.path.realpath(os.environ.get("MODULE_NAMES_ROOT") or REPO)

    def test_every_folder_a_script_puts_on_the_path_can_be_read(self):
        _, problems = inserted_folders(self.ROOT)
        self.assertEqual(problems, [])

    def test_the_scan_finds_the_folders_the_build_needs(self):  # control: a scan that reads nothing would pass the next cell
        folders, _ = inserted_folders(self.ROOT)
        got = {os.path.relpath(f, self.ROOT).replace(os.sep, "/") for f in folders}
        self.assertTrue(set(NEEDED) <= got, "missing: %s; found: %s" % (sorted(set(NEEDED) - got), sorted(got)))

    def test_no_two_folders_on_the_path_hold_a_module_of_the_same_name(self):
        folders, _ = inserted_folders(self.ROOT)
        held = shadows(folders)
        self.assertEqual({n: [os.path.relpath(f, self.ROOT) for f in fs] for n, fs in held.items()}, {})


class Plants(unittest.TestCase):
    """Each plant is a change to a COPY of the tree, which the cells above must refuse; the copy without it is clean."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = os.path.realpath(copy_of(REPO, os.path.join(self.tmp.name, "copy")))

    def names(self):
        folders, _ = inserted_folders(self.root)
        return shadows(folders)

    def test_the_unchanged_copy_is_clean(self):  # control
        self.assertEqual(self.names(), {})
        self.assertEqual(inserted_folders(self.root)[1], [])

    def test_a_second_cited_py_in_viewer_read_is_found(self):
        with open(os.path.join(self.root, "viewer", "read", "cited.py"), "w", encoding="utf-8") as f:
            f.write("# a second module of the same name\n")
        got = self.names()
        self.assertEqual(sorted(got), ["cited.py"])
        self.assertEqual(sorted(os.path.relpath(f, self.root) for f in got["cited.py"]), ["tools/galaxy", "viewer/read"])

    def test_a_shadow_between_two_other_folders_is_found(self):
        with open(os.path.join(self.root, "viewer", "sky", "make_list.py"), "w", encoding="utf-8") as f:
            f.write("# viewer/read/ has make_list.py too\n")
        self.assertEqual(sorted(self.names()), ["make_list.py"])

    def test_a_same_name_in_a_folder_no_script_adds_is_not_a_shadow(self):  # control: only folders on the path count
        os.makedirs(os.path.join(self.root, "viewer", "other"))
        with open(os.path.join(self.root, "viewer", "other", "cited.py"), "w", encoding="utf-8") as f:
            f.write("# on no path\n")
        self.assertEqual(self.names(), {})

    def test_a_new_folder_put_on_the_path_is_read_and_its_names_count(self):
        os.makedirs(os.path.join(self.root, "viewer", "other"))
        with open(os.path.join(self.root, "viewer", "other", "cited.py"), "w", encoding="utf-8") as f:
            f.write("# now on the path\n")
        with open(os.path.join(self.root, "viewer", "other", "step.py"), "w", encoding="utf-8") as f:
            f.write("import os, sys\nHERE = os.path.dirname(os.path.realpath(__file__))\nsys.path.append(HERE)\n")
        self.assertEqual(sorted(self.names()), ["cited.py"])

    def test_a_slice_assignment_is_read_like_an_insert(self):
        os.makedirs(os.path.join(self.root, "viewer", "other"))
        with open(os.path.join(self.root, "viewer", "other", "cited.py"), "w", encoding="utf-8") as f:
            f.write("# now on the path\n")
        with open(os.path.join(self.root, "viewer", "other", "step.py"), "w", encoding="utf-8") as f:
            f.write("import os, sys\nHERE = os.path.dirname(os.path.realpath(__file__))\nsys.path[:0] = [HERE]\n")
        self.assertEqual(sorted(self.names()), ["cited.py"])

    def test_a_folder_that_cannot_be_read_from_the_line_is_refused(self):
        with open(os.path.join(self.root, "tools", "galaxy", "step.py"), "w", encoding="utf-8") as f:
            f.write("import sys\nfor d in sys.argv[1:]:\n    sys.path.insert(0, d)\n")
        problems = inserted_folders(self.root)[1]
        self.assertEqual(len(problems), 1)
        self.assertIn("tools/galaxy/step.py:3", problems[0])


if __name__ == "__main__":
    unittest.main()
