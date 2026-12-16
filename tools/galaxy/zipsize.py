"""The download zip's size, stated on the reader's Home page (website item 1b).

home.html is itself inside the zip, so the size it states is a fixed point. fill() is called after a first zip: it
writes that zip's size where the mark stands, has the zip written again, and refuses when the second zip's size rounds
to a different figure. Refused then names both sizes; no figure is picked. MB means 10^6 bytes, a whole number
rounded half up, and the page says "about N MB". Stdlib only.
"""
import os

MARK = "__ZIPMB__"


class Refused(Exception):
    pass


def mb(nbytes):
    """Whole megabytes (10^6 bytes), rounded half up."""
    return (nbytes + 500_000) // 1_000_000


def fill(out, zip_again, zip_name):
    """Write the zip's size into out/home.html in place of MARK, zip again, and check the figure held. Returns it."""
    home = os.path.join(out, "home.html")
    with open(home, encoding="utf-8") as f:
        text = f.read()
    if text.count(MARK) != 1:
        raise Refused("home.html holds the zip-size mark %s %d times, not once" % (MARK, text.count(MARK)))
    first = os.path.getsize(os.path.join(out, zip_name))
    with open(home, "w", encoding="utf-8") as f:
        f.write(text.replace(MARK, str(mb(first))))
    zip_again()
    second = os.path.getsize(os.path.join(out, zip_name))
    if mb(second) != mb(first):
        raise Refused("the zip is %d bytes with the mark in home.html and %d bytes with the figure in it, which round to %d MB and %d MB: "
                      "the page cannot state its own zip's size this way; say which figure to state, or change how it is rounded"
                      % (first, second, mb(first), mb(second)))
    return mb(second)
