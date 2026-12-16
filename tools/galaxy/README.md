# tools/galaxy

This folder builds the Galaxy site package and checks it.

The build steps are `build_beta.py` (the driver), `pack_data.py`, `panels.py`, `move-scripts.mjs`, `zip.mjs`, `zipsize.py` and `loader.js`. The reader gates are `check-reader-gates.mjs`. They run over the built folder and fail the build on any fault. `make_decls.py` writes the declarations map of a compiled Lean build. `check-no-foreign-script.mjs` and `check-zh-link-font.mjs` are byte-identical copies of two checkers kept in the website repository; the gates import them.

The build's input folder is made by `refresh.py`, which also holds the reader's Python steps: `build_lean.py` (the Lean text of every star), `cited.py`, `open_end.py`, `cids.py` with its table `cids.json`, and `pin_decls.py` and `pin_modules.py` (the two pin writers; their pins are `decls.pin.json` and `viewer/shared/modules.pin.json`). The pages `refresh.py` makes come from `viewer/read/` (the reading page), `viewer/home/` (the Home page) and `viewer/sky/` (the sky); the browser files they share are in `viewer/shared/`. `data/galaxy/beta0_titles.json` and `data/galaxy/hand_decls.json` are two of its inputs. `cids.json` is a record, not an output: `cids.py` only adds entries, and a table started again would number from c1 and break the `#cN` links readers have shared (`docs/LAYOUT.md`, rule 7).

The build is two commands. `refresh.py` takes the input folder and makes a new one, with the readings refreshed; `build_beta.py` turns that into the site package. Four folders come from the environment (`refresh.py` stops and names the variable when one is missing):

- `GRH_DIR`: the proof's `grh` folder (`src/`, `lake-manifest.json`, `NOTICE`, `lean-toolchain`), in a git checkout;
- `RIEMANN_EXPLAINED_DIR`: a checkout of this repository, whose `data/galaxy/decls.json` must be the file `decls.pin.json` names;
- `MATHLIB_DIR`: the Mathlib checkout the proof builds against;
- `READINGS_DIR`: the readings folder of a riemann-readings checkout, at one edition.

Build:

    npm ci
    GRH_DIR=... RIEMANN_EXPLAINED_DIR=... MATHLIB_DIR=... READINGS_DIR=... \
      python3 -I -B tools/galaxy/refresh.py <input folder> <refreshed folder>
    python3 -I -B tools/galaxy/build_beta.py <refreshed folder> <out folder>

`build_beta.py` takes its pages from the folder it is given, so give it `refresh.py`'s output. The details of the inputs and of the card ids are in `viewer/read/README.md`.

Run the cells (see `docs/LAYOUT.md`, rule 3):

    npm ci
    node --test "tools/galaxy/test/*.test.mjs"
    python3 -I -B tools/galaxy/test/test_twins.py -v
    python3 -I -B tools/galaxy/test/test_pins.py -v
    python3 -I -B tools/galaxy/test/test_make_decls.py -v
    python3 -I -B tools/galaxy/test/test_module_names.py -v
    python3 -I -B tools/galaxy/test/test_cids_record.py -v
    python3 -I -B viewer/read/test/test_card_titles.py -v
    python3 -I -B viewer/read/test/test_phone_overflow.py -v
    python3 -I -B viewer/sky/test_add_read.py
