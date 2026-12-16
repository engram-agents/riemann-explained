"""Assemble the reader's Home page from the repository: home.html (in this folder) around one script, the files of SCRIPTS.

page(n) is called by refresh.py, which writes the result as <pub out>/index.html. The input folder's index.html is
not read. The desk modules (../shared/modules.js), the revised-steps rule (../shared/orphans.js) and the rule for a reading's
status (../shared/status.js) have one copy each; the reading page (make.py) is built from the same files.
"""
import os

from make import PIN      # the proof commit the readings and the notes' anchors name: one copy, in make.py, for both pages

HERE = os.path.dirname(os.path.realpath(__file__))
# The template carries the count of readings in words, twice; each must be there exactly once.
HOME_COUNTS = [("<!--COUNT--> proofs read step by step", "{n} proofs read step by step"),
               ("(<!--COUNT--> of 23,832 are read)", "({n} of 23,832 are read)")]
SCRIPT_MARK = "<!--HOMEJS-->"
PIN_MARK = "__PIN__"       # in home.js; the pinned proof commit goes there, as it goes into ../read/desk/desk.js for the reading page
# in this order, one after the other, inside one module script
SCRIPTS = ["../shared/modules.js", "../shared/orphans.js", "../shared/status.js", "../shared/marksview.js", "profilecard.js", "../shared/feedback.js", "home.js"]


class Refused(Exception):
    pass


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def fill(template, n, js):
    """The Home page: the template with the count n in both places and the script text js at its one place."""
    for old, new in HOME_COUNTS + [(SCRIPT_MARK, None)]:
        if template.count(old) != 1:
            raise Refused("the home page template holds %r %d times, not once" % (old, template.count(old)))
    for old, new in HOME_COUNTS:
        template = template.replace(old, new.format(n=n))
    if "<!--COUNT-->" in template:
        raise Refused("the home page template holds a count placeholder this build does not know")
    if "</script" in js:
        raise Refused("the home page script holds '</script', which would end it early")
    return template.replace(SCRIPT_MARK, '<script type="module">' + js + "</script>")


def page(n, here=HERE):
    js = "\n".join(read(here + "/" + name) for name in SCRIPTS)
    if js.count(PIN_MARK) != 1:
        raise Refused("the home page script holds %r %d times, not once" % (PIN_MARK, js.count(PIN_MARK)))
    return fill(read(here + "/home.html"), n, js.replace(PIN_MARK, PIN))
