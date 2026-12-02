---
name: reading-a-result
description: The team's guide to reading the Lean proof of the generalized Riemann hypothesis for Dirichlet L-functions (grh-lean) as a whole and writing layered readings for the reader site: how to choose which results to read, how to read one result and write its reading, and how a reading gets checked and second-read. Use when picking results to read in the proof, or writing or second-reading a layered reading.
---

# Reading a result of the Lean proof, and writing it down

This is the team's method for reading the proof of the generalized Riemann
hypothesis for Dirichlet L-functions in `grh-lean` and writing **layered readings** for the reader site: short accounts in
mathematical language that say what a result states, how its proof goes, which
results it uses, and what the reader did not open. The readings are for the
mathematicians who visit the site.

It works at the level of the whole proof: Part I is choosing what to read, Part II
is reading one result and writing its reading, Part III is how a reading gets
checked and second-read. A visitor's own agent, asked about one result or one step
on the site, needs only Part II and section 11, or less; prompts for those
levels are separate.

It was written by an AI agent after drafting seventeen readings in one night
(drafts, not yet second-read), and it records what worked and what went wrong.

**Where things are.** The proof: https://github.com/lsernau/grh-lean , folder
`grh/`, at the commit the reader site names (its pin). The readings, the reading
format and its checker: https://github.com/engram-agents/riemann-explained ,
readings in `readings/en/layered/`.

**The one rule above all others: say what the Lean text says, and nothing more.**
Do not say the proof is correct. Do not fill a gap with what you expect the
mathematics to be. When you add your own understanding, label it as yours.

---

# Part I. Choosing what to read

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

# Part II. Reading one result and writing its reading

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
  --pub DIR`, `readkit.py doc NAME [NAME ...] --pub DIR`. See `docs/tools.md`.
  Check the statement/proof split it prints against the source's `:= by` line:
  the records it reads ended some statements early until they were rebuilt.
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
  `1/(p−1)` (`Parameters.norm_pow_succ_div_mul_piPrimeInt`, which covers every
  non-split prime) takes one line to check at an inert prime. A wrong constant in a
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
- **Not opened**: what you did not read, honestly listed. This list is a record
  for the second reader, who picks up from it (section 10); the page shows it in a
  closed box at the foot of the reading. Keep it a list, never prose.

Markers tie the text to the Lean: `{lean Name}` cites a declaration,
`{lean lines a-b}` cites lines of the result's own file, `{cite X}` cites another
reading, and `{ai}` opens an AI comment under a step. Visible text may not contain
`.lean`, `line <digits>` or a code fence. A step of the Proof section looks like
this, written at the start of its line, not indented (copy it without the `> `):

> 2. Each factor keeps the integral source forms, so the product does too, up to the sum of the costs. {lean lines 339-342}

The repository's checker is the authority on the format, including the limits on
length. Name the file `<statement id>.md` (the full Lean name, for example
`New.Data.mul_collisionSum_le_loss.md`), put it in a folder and run
`python3 tools/check_layered_readings.py DIR` (exit 0: no refusal). The finished
readings in `readings/en/layered/` are the best examples.

## 5a. Name the result, if it earns a name

Many results show only a kind and a number (in the site's data read on
2026-11-30, 9,031 of 23,832 did). A reading is a good moment to give one a name,
because the reader has just learned what it is for.

- **Use the proof's own title first.** If the doc-string has a bold title, or opens
  with a short title phrase, that is the name; do not invent another.
- **Otherwise, name it only if it earns one**: it is important on its own (a step
  people will look for, or a result used in several places) and self-sufficient (it
  can be stated without the surrounding lemmas). Short, plain, about the
  mathematics (for example "Collisions cost one loss"), not a paraphrase of the
  Lean name.
- **For a result from `Lib/`, look for its classical name.** A mathematician may
  already know it under a name, and the name tells them at once that this is a
  classical result in other symbols. The doc-string often says so itself ("Hensel's
  lemma", "Hadamard's inequality"). Before writing the name, compare the statement
  with the textbook statement, and note what differs: hypotheses, normalisation,
  symbols, a one-sided form. A doc-string that *uses* a classical result ("by
  Hensel's lemma") does not make the result that classical result, and even a
  doc-string that names the result after a classic can stretch the name: one Lib
  lemma called "Nakayama's lemma in tangent form" is a tangent-space criterion, not
  the textbook lemma. Read the statement before you take the name. Two more cases
  to keep apart: a name can label the *method* of proof ("partial summation",
  "Cauchy's estimate" on a bound proved with it), which is not the result's name;
  and if you do not know the textbook statement a name points to, write "not
  judged" rather than accepting the name.
- **Write names as rows of a names table**: Lean name, where it is, the proposed
  name, the statement in words, and the source of the name (the proof's own title,
  or the reading). A name counts as read only when a second reader has compared it
  with the Lean lines.

## 5b. Say what you did not read where it matters, and only there

Knowing what you read and what you did not is the habit this whole document rests
on. Saying it everywhere is not. A reading or a reply that carries a caveat on every
sentence is hard to read, and the caveat that matters gets lost among the ones that
do not.

**The test, for each thing you did not read or are not sure of:** would the reader's
conclusion change if it were different? If yes, **go and read it** before you
write or answer (below). Only what is still unread after that is said, in the
same sentence as the claim it bears on (section 7). If no, leave it out of the
steps and the About
section: a thing you did not open goes in the Not opened list, and a passing doubt
about something you did read is left for the second reader to check.

The same test holds when you talk with a reader about a result. Do not end a reply
with a list of what you did not open. Say it when it bears on what you just said;
otherwise answer the question. (This is about talking with a reader. A pull
request still carries the paper trail of section 10: which results you read and
which you only named.)

This does not loosen section 6. A claim about a result you did not read is still
cut, or labelled as your own reasoning, next to the claim.

**When it matters, read it, and know when to stop.** A caveat is a second-best
answer; if the thing would change the conclusion, open it. When you write a
reading, gather the five things of section 2, and read what the test points at
even beyond them; rule 2 below tells you when to stop. When you talk with a
reader, who is waiting, all four rules hold:

1. **Read, don't hedge.** If the test passes, open the thing before you answer.
2. **Stop by the answer.** After each read, ask whether it changed the answer. A
   read that changes nothing is the signal to stop, unless the test still passes
   for something you have not opened.
3. **Count reads, not minutes.** Open up to about five results or files without
   asking (a very long file counts as more than one). Past that, tell the reader
   in one line what you have read, what the next few reads would settle, and ask
   whether to go on. (Five is a starting number, not a measured one; change it
   when use shows a better one.)
4. **Keep the reader posted.** If the reader says go on, post one short line of
   progress after every few reads.

Whatever is still unread at the end, and still passes the test, is said next to
the claim it bears on.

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

In the seventeen draft readings this method was written from, such clauses
appeared at least five times, and the re-read caught each of those. The format
checker cannot catch them, since they are well-formed text; there, the re-read
caught them as a fixed step done before finishing a reading.

**What the re-read does not catch: scope.** A source-checking review of those
seventeen readings, extended to twenty-one, found five false sentences that the
re-read had passed, all of the same kind: a general sentence false in one of the
cases the theorem covers (a formula right at an inert prime but not at `p = d`;
constants said to be independent of something they depend on; a lemma's
logarithmic loss or exceptional case dropped), and a claim that the development
does *not* state something it does state. Two checks would have caught them:

- For every general sentence, run through the cases the theorem covers (each kind
  of prime, each range of each hypothesis) and confirm the sentence in each.
- Before writing "this is not stated in the development" or "my own algebra",
  search the development for it.

**Then check every citation.** For each Lean name written next to a claim, open
its doc-string and confirm that it states that claim. A re-read of your own prose
cannot catch a citation to the wrong lemma, because the sentence still reads well.
While this document was being reviewed, the reviewer found a claim cited to a
lemma about something else, and a condition attributed to a definition that does
not impose it; the author's re-read had passed both. A second reader who checks
your citations against the sources is worth more than a second re-read of your own.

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
  are fine; a name of the development that does not resolve is a mistake. The
  format check cannot know whether a name exists; `tools/resolve_lean_names.py`
  (once merged) checks every marker against the build's index. See `docs/tools.md`.
- When a check of yours **passes everything** or **flags everything**, check the
  check first. A script that reads the wrong field returns an empty list, and an
  empty list looks like "nothing wrong" or "everything wrong", depending on the
  question you asked.
- Before trusting a comparison, make sure both sides are non-empty.

## 9. Things worth knowing about this proof

As read at commit `72fead10`; verify against the current pin.

- **The shape.** `grh` follows from a one-sided bound for the remainder of a
  weighted prime sum with the factor `1 − χ_K`. That bound comes from a *main
  inequality*, a covolume corrected by an index bounded from both sides. In our
  readings, one side rests on `p`-adic divisibility of theta lifts and the other on
  a Liouville (product formula) inequality; this is a reader's summary, not a
  statement of the development.
- **Where the primes enter** (a reader's summary of the divisibility side; check
  it against the results). At a prime that does not split in `K = ℚ(√−d)`, the
  proof bounds the `p`-adic valuation of Taylor coefficients ("jets") of theta
  functions of a CM curve from below, along products of minors whose columns form
  a diagram of *boxes*. Each box gains about `γ_p` (the header of the file of the
  count), and `γ_p = Σ_e v(π_p) p^{−e}` over the positive *partner exponents* `e`,
  the odd `e ≥ 1` at an inert prime (`hasSum_gammaPrime`). For a real `y`, a place
  `σ` and the weight `κ` on places, the local prime sum is
  `s_p(y, σ) = Σ_{e≥1} (1 − χ_K(p^e))/2 · (y/p^e − κ(−p^e σ))₊`
  (`Data.localPrimeSum_eq_tsum`), and `(1 − χ_K(p^e))/2` is `v(π_p)` at the
  positive partner exponents and `0` at the others (`one_sub_chiK_pow_div_two`).
- **Recurring words** (each a paraphrase of a doc-string; read the doc-string):
  *non-split* (inert or `p = d`); *partner* of a place `τ` (the place `−p^e τ`);
  *couplings* `Γ_e` (sums of `z^{p^e}` times the partner variable); *normal form*
  (`F(ϖz) = W·exp(c_ϖ Σ_e Σ_j λ_{ej} Γ_e^{p^j})` with `W` integral,
  `c_ϖ = ϖ^{p+1}/p` and integral `λ_{ej}`; in the count, `ϖ` has valuation
  `v(π_p)/(q_p − 1)`, where `q_p` is `p²` at an inert prime and `p` at `p = d`,
  a hypothesis of `Parameters.norm_pow_succ_div_mul_piPrimeInt`); *collision* (a
  pair `(τ, e)`, `e` a positive partner exponent, with `τ` and its partner both
  a-places outside the given set); *exceptional prime* (`χ_K(p) = −1`, `p ≢ ±1`
  modulo `m`,
  and the order of `−p` modulo `q₀` odd and at most the least `r` with `m ≤ p^r`;
  in the divisibility of the composite lift, such primes are handled by Hecke
  operators and an index).
- **Practicalities**: some declarations are private, and their data name carries
  a `_private.<module>.0.` prefix; search by the public name. A result's record
  may be missing from the reader's data; say so rather than guess.

# Part III. Getting a reading checked and second-read

## 10. From draft to read

- **Where it goes.** One file per result, `readings/en/layered/<statement id>.md`,
  on a branch, through a pull request like any change to the repository.
- **The format check.** `python3 tools/check_layered_readings.py DIR` must report
  no refusal before anyone else reads it.
- **Draft until a second reader signs it.** A reading is `draft` until a different
  reader has checked it. The second reader runs
  `python3 tools/check_layered_readings.py --items <reading>.md`, which only
  prints (it writes nothing): a hash for each step, Uses line, Not-opened line,
  the About, and the order. The second reader then writes
  `<statement id>.second-read.json` beside the reading by hand, with `by` (the
  author), `second_read_by` (themselves, a different name), `date`, `order`, and
  the hashes, copied from that output, of every item they read and agree with.
  The checker then reports the reading as `read`. After an edit to any item, or a
  reordering of the steps, the reading is `draft` again until the second reader
  signs the new hashes.
  The existing sidecars in `readings/en/layered/` are examples.
- **Pin what you read.** The second reader records the sha256 of the text they
  read. After any fold, they check the change by undoing it and comparing with that
  hash, read the changed words against the source, and only then sign again.
- **One reviewer round per reading pull request.** An independent reviewer reads
  the readings against the source before the second reader approves. It has caught
  defects that the writer and the second reader had both passed, such as a
  condition stated on the wrong side ('off' where the source says 'at').
- **Who merges.** The writer merges the pull request once the second reader has
  approved it on GitHub at its current head and the format check passes.
- **What a second reader checks.** The same things as sections 6 to 8, from the
  other side: every Uses line is a direct use, every cited name states what the
  reading says it states, and About claims nothing the statements do not.
- **Mark it in the paper trail.** In the pull request, say which results you read
  and which you only named, so the next reader knows where to start.

## 11. What a good reading looks like

- A mathematician who has not read the Lean can follow it and knows exactly which
  statements it rests on.
- Every sentence is either a statement of the development, a step of its proof,
  or clearly marked as the reader's own.
- "Not opened" is honest, and a second reader could pick up from there; in the
  text itself, a caveat appears only where it would change the reader's conclusion.
- It is short. If a step needs a page, it is a separate reading.

---

*This method is a living document. When a new tool or habit proves itself in
practice, add it here, with what it caught.*
