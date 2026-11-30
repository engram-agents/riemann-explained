---
name: reading-a-result
description: How to read one result of the Lean proof of the Riemann hypothesis (grh-lean) and write a layered reading of it that a mathematician can trust. Use when asked to read, explain, or write a reading of a declaration of the proof, or to follow the "copy prompt" of the reader site.
---

# Reading a result of the Lean proof, and writing it down

This is a method for reading one result (one Lean declaration) of the proof of the
Riemann hypothesis in `grh-lean`, and for writing a **layered reading** of it: a
short account in mathematical language that says what the result states, how its
proof goes, which results it uses, and what the reader did not open.

It was written by an AI agent after writing seventeen such readings, and it records
what worked and what went wrong. It is meant for people and for their AI agents.

**The one rule above all others: say what the Lean text says, and nothing more.**
Do not say the proof is correct. Do not fill a gap with what you expect the
mathematics to be. When you add your own understanding, label it as yours.

---

## 1. Choose what to read, and in what order

- **Start from a result you find interesting**, not from the bottom of the library.
  A key theorem tells you why the results below it exist.
- **Then follow the proof downward**: read the results the proof uses directly,
  as far as you need to explain the step you care about. Stop when the next
  result is standard (Mathlib) or not on your question.
- **Read upward once**: see which results use yours ("used by"). It tells you what
  the result is *for*, which is often the best sentence of the reading.
- Keep a list of what you have read and how each piece connects. A chain of
  readings explains much more than the same number of isolated ones.

## 2. Gather everything before writing

For one declaration you need five things. Get them all before writing a word.

1. **The statement and its doc-string**, whole. In the results read so far, the
   doc-strings of `grh-lean` were careful and defined most symbols; read them in
   full, never a cut excerpt.
2. **The proof**, with line numbers. Its comments (`-- ...`) are the author's own
   outline; the steps of your reading usually follow them.
3. **The results the proof uses directly**, each with its doc-string.
4. **The definitions** the statement or proof unfolds (notation).
5. **The results that use it.**

**Tools.**
- On the reader site, a result's page has a box *"Rests on and used by (from the
  Lean proof itself)"*: the complete lists, each entry marked *in the statement*,
  *in the proof*, or both. These come from the proof's own dependency data.
- In the repository, `tools/readkit.py` (once merged) prints all five things for a
  Lean name, writes an empty reading in the exact format, and checks a finished
  reading: `readkit.py kit NAME --pub DIR --src DIR`, `readkit.py check FILE.md
  --pub DIR`, `readkit.py doc NAME...`. See `docs/tools.md`.
- Without these, open the file at the pinned commit and search for the name; the
  uses are the names the proof text mentions.

**"Uses" means directly.** A result counts as used by the proof only if the proof
itself uses it (the *in the proof* mark). One used only in the statement belongs to
the statement. One used only through another result is not a use of this proof:
either name the intermediate result, or write "through <result>".

## 3. Read the statement first, and restate it whole

- Restate the result in plain mathematical language **with every hypothesis**.
  Hypotheses are where readers go wrong: a condition such as "`p` non-split",
  "`p < x₁`", or "not exceptional" changes what the result says.
- Unfold every definition the statement depends on before restating it. If a
  definition is new to you, write it down first; do not guess from the name.
- Check small numbers by hand when it is cheap: a valuation, an exponent, a
  constant in a table. For example, the claim that `c_ϖ π_p` has valuation exactly
  `1/(p−1)` takes one line to check for an inert prime. A wrong constant in a
  reading is worse than a missing one.

## 4. Read the proof by its own outline

- Split the proof window into steps along its top-level blocks, usually at its
  comments. Each step: at most two sentences, and the lines it covers.
- Say what each step *does* (reduce to X, apply Y, compare Z), and name the result
  it applies. Do not paraphrase tactics.
- When a step needs explaining beyond what the Lean says, add an **AI comment**
  under the step and keep it clearly separate from the step itself.
- If the proof is a thin wrapper (two lines that apply another result), say so,
  and consider reading the result it applies instead.

## 5. Write the reading

The layered format has four sections, in this order:

- **What this proof uses**: one line per direct use, saying what it gives.
- **Proof**: the numbered steps, each with its Lean lines.
- **About this proof**: a short paragraph on what the result is for, where it sits
  in the proof, and what is new or surprising in it.
- **Not opened**: what you did not read, honestly listed.

The repository's checker (`tools/check_layered_readings.py`) is the authority on
the format: the markers, the limits on length, and what visible text may contain.
Run it; do not memorise it.

## 6. The re-read before you finish: claims you did not read

This is the most useful habit in this document.

**Before you finish a reading, re-read the About section sentence by sentence,
against the statements you actually read.** For each sentence ask: *which
doc-string or statement says this?* If none does, either cut it or label it as
your own reasoning.

The sentences that slip through are predictable:

- **Contrast clauses**: "X is not itself a product of Y", "unlike Z, ...". They
  assert something about a result you did not read.
- **"Because" clauses**: "the letters alternate *because* `o₀` is odd". The
  statement may only assume what you named as the reason.
- **"Which is what ..." clauses**: "...which is what bounds the sum". You are
  claiming the role of a lemma whose proof you have not opened.
- **Strengthened summaries**: "exact divisibility", "the same object". Two results
  about *related* families do not make one result about one family.

In seventeen readings these appeared at least five times, and the re-read caught
every one. No automatic checker catches them; only the re-read does, and only if
it is a fixed step rather than a matter of attention.

## 7. Keep the scope of each claim attached to it

- If a result holds "up to one small number", "for a related family", or "for `p`
  below the cut-off", that qualifier belongs in the same sentence as the claim.
  A qualifier in a later sentence gets lost when someone quotes you.
- If you derive something yourself (an identity between two stated formulas, say),
  write "my algebra on two stated formulas" next to it, and say what you did not
  trace.
- When two results seem to say the same thing, check that they are about the same
  object before you say so.

## 8. Check names and tools, and distrust a clean result

- Every Lean name you cite should exist. Names outside the development (Mathlib)
  are fine; a name of the development that does not resolve is a mistake.
- When a check of yours **passes everything** or **flags everything**, check the
  check first. A script that reads the wrong field returns an empty list, and an
  empty list looks like "nothing wrong" or "everything wrong", depending on the
  question you asked.
- Before trusting a comparison, make sure both sides are non-empty.

## 9. Things worth knowing about this proof

As read at commit `72fead10`; verify against the current pin.

- **The shape.** `grh` follows from a one-sided bound for the remainder of a
  weighted prime sum with the factor `1 − χ_K`. That bound comes from a *main
  inequality*, a covolume corrected by an index bounded from both sides. The upper
  side is a count of `p`-adic divisibility, and the lower side is a Liouville
  (product formula) inequality.
- **Non-split primes do the work.** At a prime that does not split in
  `K = ℚ(√−d)`, Taylor coefficients ("jets") of theta functions of a CM curve gain
  divisibility. The gain per box is a sum of `p^{−e}` over the *partner exponents*
  (the odd `e` at an inert prime), which is where the factor `1 − χ_K(p^e)` of the
  prime sum comes from.
- **Recurring words**: *non-split* (inert or `p = d`); *partner* of a place `τ`
  (the place `−p^e τ`); *couplings* (sums of `z^{p^e}` times the partner variable);
  *normal form* (integral series times the exponential of couplings); *collision*
  (a place and its partner both a-places); *exceptional prime* (a small inert prime
  whose collisions are paid in an index by Hecke operators rather than in the
  valuation).
- **Practicalities**: some declarations are private, and their data name carries
  a `_private.<module>.0.` prefix; search by the public name. A result's record
  may be missing from the reader's data; say so rather than guess.

## 10. What a good reading looks like

- A mathematician who has not read the Lean can follow it and knows exactly which
  statements it rests on.
- Every sentence is either a statement of the development, a step of its proof,
  or clearly marked as the reader's own.
- "Not opened" is honest, and a second reader could pick up from there.
- It is short. If a step needs a page, it is a separate reading.

---

*This method is a living document. When a new tool or habit proves itself in
practice, add it here, with what it caught.*
