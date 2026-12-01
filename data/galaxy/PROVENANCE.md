# Pinned inputs of the Galaxy build

A file here is read by a build and no program in this repository makes it yet. Each file has ONE line below: what it is, who made it,
from what, and its sha256. A cell compares every file with its line and fails, naming both values, when they differ.
(`docs/LAYOUT.md`, rule 5.)

| File | What it is | Made by, from what | sha256 |
|---|---|---|---|
| `pill.html` | The site's navigation pill (Home, Readings, Final theorem) and the script that opens `#s<index>`; appended to the sky page by `viewer/sky/make_sky.py` | The website team; copied byte for byte from `tools/galaxy/sky/pill.html` of engram-agents/website at commit `dec59c2b9247a0a9e47d85c53b1a9b11f1a0d769`. The website owns site chrome: when it hosts the pinned Galaxy artifact (plan P3) the pill moves out of the artifact and this file goes. Generator: none (hand-written). | `c5350f6833d5ce318e016e8a7d9187c3c163c0985195cd0f6635d1c34ca8fd7a` |
