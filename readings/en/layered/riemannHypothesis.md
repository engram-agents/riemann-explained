## What this proof uses
- The Riemann hypothesis, the statement proved, as Mathlib states it: every complex `s` with `ζ(s) = 0`, other than the trivial zeros `−2, −4, …` and other than `1`, has `Re s = 1/2`. {lean RiemannHypothesis}
- The zeros of zeta on the line: from the non-vanishing of all Dirichlet `L`-functions right of `1/2`, every nontrivial zero of `ζ` has `Re s = 1/2`. {lean New.zeta_zeros_on_line}
- The main theorem: every Dirichlet `L`-function is nonzero where `Re s > 1/2`, the pole of the principal character at `s = 1` excepted. {lean New.grh}

## Proof
1. Input, the main theorem 1.4.69: no Dirichlet `L`-function vanishes for `Re s > 1/2`, the principal character's pole at `1` excepted. Output, by the zeros of zeta on the line: no zero of `ζ` right of the line away from `1`, none left by symmetry, so all nontrivial ones are on it. {lean lines 5-5}

## About this proof
This is the Riemann hypothesis, in the form Mathlib states it, as the final file proves it. The proof is one application: the main theorem (1.4.69) says that no Dirichlet `L`-function vanishes to the right of `Re s = 1/2`, and the lemma on the zeros of zeta (whose reading shows the step) turns that, for the character modulo `1`, into: every nontrivial zero of `ζ` lies on the line. All the depth is in the main theorem. The same file also derives, from the main theorem, the half-plane form for all Dirichlet `L`-functions, and the form with zeros on the line in the strip, through the companion lemma for `L`-functions.

## Not opened
- The proof of the main theorem (1.4.69): its reading starts there.
