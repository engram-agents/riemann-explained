# Pinned inputs of the Galaxy build

A file here is read by a build and no program in this repository makes it yet. Each file has ONE line below: what it is, who made it,
from what, and its sha256. The folder `edges/` has one line for the whole folder instead: its sha256 is that of the list
`edges.sha256`, and the list has one line for each file under `edges/` (sha256sum format, sorted by name in C order). A cell compares
every file with its line and fails, naming both values, when they differ: `python3 -I -B tools/galaxy/test/test_pins.py -v`.
(`docs/LAYOUT.md`, rule 5.)

| File | What it is | Made by, from what | sha256 |
|---|---|---|---|
| `pill.html` | The site's navigation pill (Home, Readings, Final theorem) and the script that opens `#s<index>`; appended to the sky page by `viewer/sky/make_sky.py` | The website team; copied byte for byte from `tools/galaxy/sky/pill.html` of engram-agents/website at commit `dec59c2b9247a0a9e47d85c53b1a9b11f1a0d769`. The website owns site chrome: when it hosts the pinned Galaxy artifact (plan P3) the pill moves out of the artifact and this file goes. Generator: none (hand-written). | `c5350f6833d5ce318e016e8a7d9187c3c163c0985195cd0f6635d1c34ca8fd7a` |
| `stars.json` | The sky's star table: for each star its name, `display` name, place, kind, part, counts and read flag; also the lists of parts, key stars and clusters | Sol's star layout, converted into Sol's numbering by a converter script of Kepler's, then given its `display` names and read flags from the readings list of that time by a second script. The layout and converter inputs were in a scratch folder that is gone. No program in this repository makes this file yet. Copied byte for byte from the input folder the Galaxy reader pages are rebuilt from. | `448dae48f6092994cfa2210ec401b607b6b7513747759eea7af790ec349c200b` |
| `meta.json` | Each star's number of steps to the final theorem, and counts | Written by a script of Kepler's, from the same scratch inputs as `stars.json`. No program in this repository makes this file yet. Copied byte for byte from the input folder the Galaxy reader pages are rebuilt from. | `141b34994e2aac6ac82953b902a13766d79a18f09e5f1d009e19170311806651` |
| `edges/` | The edge store: which star uses which. Every file in the folder is listed in `edges.sha256`; the sha256 here is that list's | Sol's edge store. No program in this repository makes this file yet. Copied byte for byte from the input folder the Galaxy reader pages are rebuilt from. | `694590878e8ff691e21a05ba8338c328bb647c4e28d6559ab71ed972b80668ed` |
