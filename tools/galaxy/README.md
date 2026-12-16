# tools/galaxy

This folder builds the Galaxy site package and checks it.

The build steps are `build_beta.py` (the driver), `pack_data.py`, `panels.py`, `move-scripts.mjs`, `zip.mjs`, `zipsize.py` and `loader.js`. The reader gates are `check-reader-gates.mjs`. They run over the built folder and fail the build on any fault. `make_decls.py` writes the declarations map of a compiled Lean build. `check-no-foreign-script.mjs` and `check-zh-link-font.mjs` are byte-identical copies of two checkers kept in the website repository; the gates import them.

The build's input folder is still made by `refresh.py` in the website repository. It stays there until the page makers move here.

Build:

    npm ci
    python3 -I tools/galaxy/build_beta.py <input folder> <out folder>

Run the cells (see `docs/LAYOUT.md`, rule 3):

    npm ci
    node --test "tools/galaxy/test/*.test.mjs"
    python3 -I -B tools/galaxy/test/test_twins.py -v
    python3 -I -B tools/galaxy/test/test_pins.py -v
    python3 -I -B tools/galaxy/test/test_make_decls.py -v
