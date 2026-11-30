## What this proof uses
- Standing assumption: the non-vanishing of every Dirichlet `L`-function to the right of the critical line, the statement of the main theorem 1.4.69 (next line), taken as a hypothesis.
- Non-vanishing right of `1/2`: for every `N ≥ 1`, every Dirichlet character `χ` modulo `N` and every complex `s` with `Re s > 1/2`, if `χ` is not principal or `s ≠ 1`, then `L(s, χ) ≠ 0`. {lean DirichletLNonvanishingRightOfHalf}
- The zeros of zeta on the line, the statement proved: every complex `s` with `ζ(s) = 0`, other than the trivial zeros `−2, −4, …` and other than `1`, has `Re s = 1/2`. {lean RiemannZetaZerosOnLine}
- The value at `0`: `ζ(0) = −1/2`. {lean riemannZeta_zero}
- Zeta and the completed zeta: for `s ≠ 0`, `ζ(s) = Λ(s)/Γ_ℝ(s)`, with `Λ` the completed zeta function. {lean riemannZeta_def_of_ne_zero}
- The poles of `Γ_ℝ(s) = π^(−s/2) Γ(s/2)`, where Mathlib gives it the value `0`: `Γ_ℝ(s) = 0` exactly when `s = −2n` for a natural number `n`. {lean Complex.Gammaℝ_eq_zero_iff}
- Zeta as an `L`-function: for the character `χ` modulo `1`, `L(s, χ) = ζ(s)`. {lean DirichletCharacter.LFunction_modOne_eq}
- The functional equation: `Λ(1 − s) = Λ(s)` for every complex `s`. {lean completedRiemannZeta_one_sub}

## Proof
1. Take a zero `s` of `ζ` that is not a trivial zero and not `1`; it is not `0` either, since `ζ(0) = −1/2`. {lean lines 48-49}
2. `Γ_ℝ(s) ≠ 0`, where `ζ(s) = Λ(s)/Γ_ℝ(s)` with `Λ` the completed zeta function. Mathlib's `Γ_ℝ` is `0` only at `0, −2, −4, …`, and all of them are excluded. {lean lines 50-53}
3. So `Λ(s) = 0`, as `ζ(s) = Λ(s)/Γ_ℝ(s) = 0` with `Γ_ℝ(s) ≠ 0`. By the functional equation `Λ(1 − s) = Λ(s) = 0`, and as `s ≠ 1`, so `1 − s ≠ 0`, `ζ(1 − s) = Λ(1 − s)/Γ_ℝ(1 − s)`, which is `0` as its numerator is: the zero `s` of `ζ` gives the zero `1 − s`. {lean lines 54-59}
4. `ζ` is the `L`-function of the character modulo `1`, so the hypothesis gives `Re z ≤ 1/2` for every zero `z ≠ 1` of `ζ`. {lean lines 60-62}
5. Applied to `s` and to `1 − s`: `Re s ≤ 1/2` and `1 − Re s ≤ 1/2`, so `Re s = 1/2`. {lean lines 63-65}

## About this proof
This is how the Riemann hypothesis for `ζ` follows from the main theorem. The main theorem (1.4.69) holds for every Dirichlet character, in particular for the one modulo `1`, whose `L`-function is `ζ`: so `ζ` has no zero with `Re s > 1/2` away from the point `1`, where nothing is stated. The functional equation `Λ(1 − s) = Λ(s)` of the completed zeta function reflects a zero `s ≠ 1` to the zero `1 − s`, except where `Γ_ℝ` has a pole, which is exactly at the trivial zeros `−2, −4, …` and at `0`; those are excluded or are not zeros. So every nontrivial zero lies on `Re s = 1/2`. The functional equation and the poles of `Γ_ℝ` come from Mathlib; the file calls this step the known passage from the half-plane to the line. The statement proved is Mathlib's own statement of the Riemann hypothesis, as the final file `riemannHypothesis` uses it.

## Not opened
- The proofs of the functional equation and of the facts on `Γ_ℝ` (Mathlib).
- The proof of the main theorem (1.4.69).
