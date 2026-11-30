## What this proof uses
- Standing assumption: the non-vanishing of every Dirichlet `L`-function to the right of the critical line, the statement of the main theorem 1.4.69 (next line), taken as a hypothesis.
- Non-vanishing right of `1/2`: for every `N ≥ 1`, every Dirichlet character `χ` modulo `N` and every complex `s` with `Re s > 1/2`, if `χ` is not principal or `s ≠ 1`, then `L(s, χ) ≠ 0`. {lean DirichletLNonvanishingRightOfHalf}
- Zeros on the line, the statement proved: for every `N ≥ 1`, every Dirichlet character `χ` modulo `N` and every complex `s` with `0 < Re s < 1`, if `L(s, χ) = 0` then `Re s = 1/2`. {lean DirichletLZerosOnLine}
- Symmetry of the zeros: if `L(s, χ) = 0`, `Re s ≠ 0` and `s ≠ 1`, then either the gamma factor of `χ` (next line) vanishes at `s`, or `L(1 − s, χ⁻¹) = 0`; this is the functional equation of the primitive character inducing `χ`, keeping only the reflection of zeros. {lean New.gammaFactor_eq_zero_or_LFunction_one_sub_eq_zero}
- The gamma factor: `Γ_ℝ(s)` if `χ` is even and `Γ_ℝ(s + 1)` otherwise. {lean DirichletCharacter.gammaFactor}
- `Γ_ℝ(s) = π^(−s/2) Γ(s/2)` is not zero where `Re s > 0`. {lean Complex.Gammaℝ_ne_zero_of_re_pos}

## Proof
1. Take `χ` modulo `N` and a zero `s` of `L(·, χ)` with `0 < Re s < 1`; then `s ≠ 1` and `1 − s ≠ 1`. {lean lines 29-31}
2. The gamma factor of `χ` does not vanish at `s`, since `Re s > 0` and `Re(s + 1) > 0`. {lean lines 32-35}
3. So, by the symmetry of the zeros (as `Re s > 0` and `s ≠ 1`), `1 − s` is a zero of `L(·, χ⁻¹)`. {lean lines 36-37}
4. Neither zero lies to the right of `1/2`: by the hypothesis, `Re s ≤ 1/2` (as `s ≠ 1`) and `Re(1 − s) ≤ 1/2` (as `1 − s ≠ 1`). {lean lines 38-41}
5. So `Re s ≥ 1/2` and `Re s ≤ 1/2`, that is, `Re s = 1/2`. {lean lines 42-42}

## About this proof
This is the last step from the main theorem to the usual form of the generalized Riemann hypothesis for Dirichlet `L`-functions: every zero in the critical strip `0 < Re s < 1` lies on the line `Re s = 1/2`. The main theorem (1.4.69) rules out zeros to the right of the line. The functional equation reflects a zero `s` of `L(·, χ)` to the zero `1 − s` of `L(·, χ⁻¹)`, as long as the gamma factor is not zero at `s`, which holds in the strip. So a zero left of the line would give one right of it, for `χ⁻¹`, and the main theorem rules that out too. This is the known passage from a half-plane to the line (the file says so); all the depth is in 1.4.69. Its user is the theorem `LFunction_eq_zero_re` of the final file.

## Not opened
- The proof of the symmetry of the zeros (the functional equation of the primitive character, from Mathlib, and the passage from `χ` to it).
- The proof of the main theorem (1.4.69).
