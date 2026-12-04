"""Write the declarations map of a compiled build: for each module, the `decls` object of its compiled Lean index.

    python3 -I -B tools/galaxy/make_decls.py --ilean-dir DIR --out FILE

Every regular file under DIR (a build's `lib/lean` folder) whose name ends `.ilean` is read, as JSON data only; other
files are ignored. FILE gets one JSON object, {module name: that file's `decls` object}, a declaration's name giving
the eight integers of its ranges, copied unchanged. Keys are sorted at every level, there are no spaces, the text is
UTF-8 and ends with one newline, so the same input gives the same bytes. Nothing in DIR is run and nothing is written
under it.

Refused, with one line on stderr for each fault of the run (sorted; the file named by its path under DIR; each
duplicated key name once per file, however many objects of the file give it twice), exit 1, and FILE neither created
nor changed: a symlink or anything that is not a regular file under the `.ilean` name; a linked
folder; a folder or file that cannot be read; a file that is not a UTF-8 JSON object; a key given twice in one JSON
object; a `version` that is not the integer 5; a `module` that is missing, not text, or not the file's path without
`.ilean` with "." for "/"; a `decls` that is not an object; a value in it that is not a list of exactly eight
non-negative integers; a name that is not valid text; two files giving one module name. No `.ilean` file at all is
refused too.

Exit 0 written; 1 refused or FILE could not be written; 2 usage error, DIR not a folder, or FILE inside DIR.
Cells: tools/galaxy/test/test_make_decls.py.
"""

import sys
if sys.version_info[:2] < (3, 12):
    raise SystemExit("make_decls.py: needs Python 3.12 or newer (tested with 3.12); this is %d.%d.%d at %s" % (sys.version_info[0], sys.version_info[1], sys.version_info[2], sys.executable))

import argparse
import json
import os
import stat
import tempfile

NAME = "make_decls.py"
SUFFIX = ".ilean"
VERSION = 5
RANGES = 8


def serialise(value):
    """The bytes of the output file for `value`."""
    text = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return (text + "\n").encode("utf-8")


def shown(path):
    """`path` as it stands, or escaped when it would not print on one line."""
    return path if path.isprintable() else path.encode("unicode_escape").decode("ascii")


def is_text(value):
    """False for a string that cannot be written as UTF-8 (a lone surrogate)."""
    try:
        value.encode("utf-8")
    except UnicodeEncodeError:
        return False
    return True


def find(root, faults):
    """The `.ilean` files under `root` as (name with "/", path) pairs, sorted. Faults are added as (name, what)."""
    found = []

    def relative(path):
        return os.path.relpath(path, root).replace(os.sep, "/")

    def unlisted(error):
        faults.append((relative(error.filename), "a folder that cannot be listed (%s)" % error.strerror))

    for top, dirs, names in os.walk(root, onerror=unlisted):      # does not go into linked folders
        for n in dirs + names:
            path = os.path.join(top, n)
            wanted = n.endswith(SUFFIX)
            try:
                mode = os.lstat(path).st_mode
                if stat.S_ISLNK(mode):
                    if wanted:
                        faults.append((relative(path), "a symlink"))
                    else:
                        try:
                            target = os.stat(path).st_mode
                        except (FileNotFoundError, NotADirectoryError):
                            continue                                # leads nowhere, so it hides no file
                        if stat.S_ISDIR(target):
                            faults.append((relative(path), "a linked folder"))
                elif wanted and not stat.S_ISREG(mode):
                    faults.append((relative(path), "not a regular file"))
                elif wanted:
                    found.append((relative(path), path))
            except OSError as error:
                faults.append((relative(path), "cannot be examined (%s)" % error.strerror))
    return sorted(found)


def parse(data, twice):
    """The JSON value of `data` (UTF-8 bytes). Keys given twice in one object are added to the set `twice`."""
    def pairs(items):
        made = {}
        for key, value in items:
            if key in made:
                twice.add(key)
            made[key] = value
        return made

    def constant(word):
        raise ValueError("%s is not JSON" % word)

    return json.loads(data.decode("utf-8"), object_pairs_hook=pairs, parse_constant=constant)


def one_file(name, path, faults):
    """(module name or None, decls) of one file; every fault of the file is added to `faults`."""
    def fault(what):
        faults.append((name, what))

    try:
        with open(path, "rb") as f:
            data = f.read()
    except OSError as error:
        fault("cannot be read (%s)" % error.strerror)
        return None, {}
    twice = set()
    try:
        value = parse(data, twice)
    except (ValueError, RecursionError):
        fault("not a UTF-8 JSON object")
        return None, {}
    if type(value) is not dict:
        fault("not a UTF-8 JSON object")
        return None, {}
    for key in twice:
        fault("duplicate key %r in one JSON object" % key)
    version = value.get("version")
    if type(version) is not int or version != VERSION:
        fault("version is missing or not the integer %d" % VERSION)
    module = value.get("module")
    expected = name[:-len(SUFFIX)].replace("/", ".")
    if type(module) is not str:
        fault("module is missing or not text")
        module = None
    elif module != expected:
        fault("module %r is not the one of the path, %r" % (module, expected))
        module = None
    elif not is_text(module):
        fault("module name %r is not valid text" % module)
        module = None
    decls = value.get("decls")
    if type(decls) is not dict:
        fault("decls is missing or not an object")
        return module, {}
    for key, ranges in decls.items():
        if not is_text(key):
            fault("decls name %r is not valid text" % key)
        if not (type(ranges) is list and len(ranges) == RANGES and all(type(i) is int and i >= 0 for i in ranges)):
            fault("decls %r is not a list of exactly %d non-negative integers" % (key, RANGES))
    return module, decls


def collect(root):
    """(the map, the faults as sorted lines, the number of `.ilean` files read)."""
    faults = []
    found = find(root, faults)
    value, source = {}, {}
    for name, path in found:
        module, decls = one_file(name, path, faults)
        if module is None:
            continue
        if module in source:
            faults.append((name, "gives module %r, which %s gives too" % (module, shown(source[module]))))
        else:
            source[module] = name
            value[module] = decls
    return value, sorted("%s: %s" % (shown(name), what) for name, what in faults), len(found)


def write(target, data):
    """Replace `target` with `data` in one step: a temporary file beside it, then a rename. Raises OSError."""
    try:
        old = os.lstat(target).st_mode
    except FileNotFoundError:
        old = None
    if old is not None and stat.S_ISREG(old):
        mode = stat.S_IMODE(old)
    else:
        mask = os.umask(0)
        os.umask(mask)
        mode = 0o666 & ~mask
    handle, temporary = tempfile.mkstemp(prefix=".make_decls-", suffix=".tmp", dir=os.path.dirname(target))
    try:
        with os.fdopen(handle, "wb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        os.chmod(temporary, mode)
        os.replace(temporary, target)
        temporary = None
    finally:
        if temporary is not None:
            os.unlink(temporary)


def main(argv):
    p = argparse.ArgumentParser(prog=NAME, allow_abbrev=False,
                                description="Write the declarations map of a build's compiled Lean index files.")
    p.add_argument("--ilean-dir", required=True, metavar="DIR", help="the lib/lean folder of a compiled build")
    p.add_argument("--out", required=True, metavar="FILE", help="the JSON file to write")
    args = p.parse_args(argv)
    if not os.path.isdir(args.ilean_dir):
        print("%s: --ilean-dir %s is not a folder" % (NAME, shown(args.ilean_dir)), file=sys.stderr)
        return 2
    leaf = os.path.basename(args.out)
    if leaf in ("", ".", ".."):
        print("%s: --out %s does not name a file" % (NAME, shown(args.out)), file=sys.stderr)
        return 2
    root = os.path.realpath(args.ilean_dir)
    parent = os.path.realpath(os.path.dirname(args.out) or ".")
    if os.path.commonpath([root, parent]) == root:
        print("%s: --out %s is inside --ilean-dir; nothing is written there" % (NAME, shown(args.out)), file=sys.stderr)
        return 2
    value, faults, count = collect(args.ilean_dir)
    if faults:
        for line in faults:
            print(line, file=sys.stderr)
        return 1
    if not count:
        print("%s: no .ilean file under %s" % (NAME, shown(args.ilean_dir)), file=sys.stderr)
        return 1
    try:
        write(os.path.join(parent, leaf), serialise(value))
    except OSError as error:
        print("%s: cannot write %s: %s" % (NAME, shown(args.out), error.strerror or error), file=sys.stderr)
        return 1
    print("%s: wrote %d modules, %d declarations" % (NAME, len(value), sum(len(d) for d in value.values())))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
