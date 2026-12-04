## What this proof uses
- Standing assumptions: a prime `ℓ`, the ring `ℤ̄_ℓ` of integers of `ℚ̄_ℓ`, and the valuation `v` on it with `v(ℓ) = 1`, valued in `[0, ∞]`; a finite set `σ` of `#σ` variables and finitely many indices `i`. {lean New.intQpBar} {lean New.ellVal}
- Radius exponents (7.4.269): for a rational `ρ` and `h₀`, the exponents `h` with `1 ≤ h ≤ h₀` and `1 / φ(ℓ^h) ≤ ρ`, where `φ` is Euler's function. {lean New.Selmer.radiusExponents}
- Moving one coordinate (7.4.287): let `δ < 1`, and let `δ` times the sum of `1 / (h + 1)` over the radius exponents `h` of `ρ` up to `h₀` exceed a real `C ≥ 0`. Let polynomials `P_i` over `ℤ̄_ℓ` in `σ` and points `y_i` have `v(y_i(u)) ≥ ρ` at one variable `u` and `Σ_i v(P_i(y_i)) ≤ C`. {lean New.Selmer.exists_ellVal_eval_update_le_add}
- Its conclusion: some `ξ` with `ξ^(ℓ^h₀) = 1` and `v(ξ − 1) ≤ ρ` makes each `v(P_i(y_i))`, and also their sum, grow by at most `δ` when the coordinate `u` of every `y_i` is replaced by `ξ − 1`. {lean New.Selmer.exists_ellVal_eval_update_le_add}
- The conclusion (7.4.288): let `δ < 1`, `#σ δ ≤ 1`, and `δ` times that sum exceed `B + 1` for a real `B ≥ 0`. Let `P_i` and points `z_i` with all coordinates of valuation at least `ρ` have `Σ_i v(P_i(z_i)) ≤ B`, and let `S` be a set of the variables. {lean New.Selmer.exists_ellVal_eval_piecewise_le_add}
- Its roots: `ζ_u` with `ζ_u^(ℓ^h₀) = 1` and `v(ζ_u − 1) ≤ ρ` for `u ∈ S` such that, with the coordinates of each `z_i` in `S` replaced by the `ζ_u − 1`, the same for all `i`, each `v(P_i(z_i))` grows by at most `#S δ` and their sum stays at most `B + #S δ`. {lean New.Selmer.exists_ellVal_eval_piecewise_le_add}

## Proof
1. Induct on the finite set `S`. {lean lines 440-440}
2. For `S` empty, nothing is replaced: take every `ζ_u = 1`, and the bounds are the hypotheses. {lean lines 441-441}
3. For `S` with a new variable `j` added, the induction hypothesis gives roots `ζ_u` for `u ∈ S`; let `y_i` be `z_i` with its coordinates in `S` replaced by the `ζ_u − 1`. As `#S δ ≤ #σ δ ≤ 1`, `Σ_i v(P_i(y_i)) ≤ B + #S δ ≤ B + 1`. {lean lines 442-449}
4. As `j ∉ S`, `y_i(j) = z_i(j)` has valuation at least `ρ`, so moving one coordinate with `C = B + 1` gives `ξ` for the coordinate `j`. {lean lines 450-452}
5. As `j ∉ S`, replacing the coordinates in `S` by the `ζ_u − 1` and the coordinate `j` by `ξ − 1` gives `y_i` with its coordinate `j` replaced by `ξ − 1`. {lean lines 453-458}
6. The new roots are `ξ` at `j` and the `ζ_u` for `u ∈ S`, with `ξ^(ℓ^h₀) = 1`, `v(ξ − 1) ≤ ρ` and the same for each `ζ_u`. Adding the two losses, each value grows by at most `#S δ + δ = #(S ∪ {j}) δ`, and the sum stays at most `B + #S δ + δ`. {lean lines 459-467}

## About this proof
This is the induction that moves several coordinates one at a time. Each step moves one coordinate `j` with the one-coordinate lemma (7.4.287) and loses at most `δ` in each value and in their sum. That lemma needs the current sum of values to be at most a bound `C` below `δ` times the sum of `1 / (h + 1)`. Here `C = B + 1`, and the condition `#σ δ ≤ 1` keeps the running sum `B + #S δ` at most `B + 1` at every step, so one `h₀` serves all the steps. Its user, 7.4.289, applies it with `S` all of `σ`.

## Not opened
- The proof of moving one coordinate (7.4.287).
- The definitions of `ℤ̄_ℓ`, of the valuation `v` and of the radius exponents, beyond the words above.
