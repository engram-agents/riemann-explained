# The sky page: design notes

These notes were the HTML comment at the top of `explorer.html` until riemann-explained issue 377. They moved here unchanged (from `main` at 830d1a3), because a comment in the page ships to every reader who views the source. The page keeps a one-line pointer to this file.

```text
  THROWAWAY PROTOTYPE of the bird's-eye view of the proof as a star field: one self-contained page, our own code, no library.
  Not part of the viewer and not through the gate. Made-up positions unless a data file is given:  index.html?data=stars.json

  THE LOOK, v3 (Ariadne's look v1.2): anything star-shaped is a declaration (no decorative background dots); decoration varies all stars alike.
    star colour = its kind (theorem #ffd166, lemma #7aa2ff, definition #5eead4, structure #c4a1ff, other #b9bfd0); the HUE belongs to the cloud only
    size = log of how many results cite it (1.5 to 9 px) and brightness in four steps (40/60/80/100%) by the same number
    filled disc = an argument, ring = a library result;  a white point in the centre (from 3 px up) = we have read it
    four-point spikes (fixed screen size) + the name = the main result of a part, and the sun (the final theorem); a cloud = a pre-blurred density image of one part's stars
    a constellation = a named result and its steps two levels down (at most 12 stars) with the true-use lines; shown only when selected or nearest the centre at box zoom
    decoration only (all off with reduced motion): the haze, the cloud breathing, the +-5% twinkle of the 200 largest stars, the pulse along a constellation line
    FALLBACK: a file without stars.kindname AND stars.cites gets v2's look (colour = part, size = uses, brightness = read) and v2's Key lines; the Key is paired with the look.

  DATA SHAPE (arrays of one length N under `stars`; world coordinates roughly -1..1, y up):
    { "parts":    [ { "name": "..." } ... ],                                            // one per cloud (any number)
      "lib": 9, "notused": 8,                                                           // OPTIONAL: which clouds are the library and the names the final theorem does not use (absent: 9 and 8); hues go by index modulo the nine-hue palette
      "stars":    { "x": [..], "y": [..], "kind": [..], "part": [..], "uses": [..], "read": [..], "kindname": [..], "cites": [..] },   // kind 0 argument, 1 library, 2 the final theorem; kindname 0 theorem 1 lemma 2 definition 3 structure 4 other
      "keys":     [ { "star": i, "name": "..." } ... ],                                // the main result of each part that has one (eight in the real file)
      "clusters": [ { "star": i, "name": "...", "members": [i..], "edges": [[a,b]..] } ... ] }        // a named result and its steps (<= 12 stars)
    Samples without a file (prototype only):  ?sample=v3 (default, ten clouds)   ?sample=v2 (no kindname/cites)   ?sample=compact (24 clouds, lib 22 and notused 23 in the data)   ?sample=ring (as v3, the key stars in a tight ring round the sun, as in the real files)   ?sample=ringtight (the ring so tight that no free place is left for the sun's name)
```
