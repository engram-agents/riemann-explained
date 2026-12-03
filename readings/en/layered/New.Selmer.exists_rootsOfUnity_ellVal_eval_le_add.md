## What this proof uses
- Standing assumptions: a prime `ℓ`, the ring `ℤ̄_ℓ` of integers of `ℚ̄_ℓ`, and the valuation `v` on it with `v(ℓ) = 1`, valued in `[0, ∞]`. {lean New.intQpBar} {lean New.ellVal}
- Radius exponents (7.4.269): for a rational `ρ` and `h₀`, the exponents `h` with `1 ≤ h ≤ h₀` and `1 / φ(ℓ^h) ≤ ρ`, where `φ` is Euler's function. {lean New.Selmer.radiusExponents}
- The harmonic sum (7.4.271): for `ρ > 0`, `δ > 0` and any real `C ≥ 0`, there is `h₀` such that `δ` times the sum of `1 / (h + 1)` over the radius exponents `h` of `ρ` up to `h₀` exceeds `C`. {lean New.Selmer.exists_lt_mul_sum_radiusExponents}
- Moving the coordinates (7.4.288): let `δ < 1` and `#σ δ ≤ 1` for a finite set `σ` of `#σ` variables, and, for a real `B ≥ 0`, let `δ` times the sum of `1 / (h + 1)` over the radius exponents `h` of `ρ` up to `h₀` exceed `B + 1`. Let finitely many polynomials `P_i` over `ℤ̄_ℓ` in `σ` and points `z_i` with coordinates of valuation at least `ρ` have `Σ_i v(P_i(z_i)) ≤ B`. {lean New.Selmer.exists_ellVal_eval_piecewise_le_add}
- Its conclusion: for any set `S` of the variables, the coordinates of each `z_i` in `S` can be replaced by numbers `ζ_u − 1`, the same for all `i`, with `ζ_u^(ℓ^h₀) = 1` and `v(ζ_u − 1) ≤ ρ` for `u ∈ S`, so that each `v(P_i(z_i))` grows by at most `#S δ`, and their sum stays at most `B + #S δ`. {lean New.Selmer.exists_ellVal_eval_piecewise_le_add}
- The conclusion (7.4.289): given a natural number `s₀`, a rational `ρ > 0`, a real `B ≥ 0` and `ε > 0`, there is `h₀` such that finitely many polynomials `P_i` over `ℤ̄_ℓ` in one set of at most `s₀` variables, at points `z_i` whose coordinates have valuation at least `ρ`, with `Σ_i v(P_i(z_i)) ≤ B`, give roots as on the next line. {lean New.Selmer.exists_rootsOfUnity_ellVal_eval_le_add}
- Its roots: `ζ_u`, one for each variable `u`, with `ζ_u^(ℓ^h₀) = 1`, `v(ζ_u − 1) ≤ ρ` and `v(P_i((ζ_u − 1)_u)) ≤ v(P_i(z_i)) + ε` for every `i`. {lean New.Selmer.exists_rootsOfUnity_ellVal_eval_le_add}

## Proof
1. Let `δ = min(ε, 1) / (s₀ + 2)`. As `ε > 0`, `δ > 0`, and as `min(ε, 1) ≤ 1 < s₀ + 2`, `δ < 1`. {lean lines 486-492}
2. By the harmonic sum with `C = B + 1`, which applies as `δ > 0`, take `h₀` such that `δ` times the sum of `1 / (h + 1)` over the radius exponents `h` of `ρ` up to `h₀` exceeds `B + 1`. {lean lines 493-495}
3. Let the variables `σ`, at most `s₀` of them, the `P_i` and the `z_i` be as in the statement. Then `#σ δ ≤ (s₀ + 2) δ = min(ε, 1)`, so `#σ δ ≤ ε` and `#σ δ ≤ 1`. {lean lines 496-501}
4. By steps 1 to 3 and the hypotheses, moving the coordinates with `S` all of `σ` gives `ζ_u` with `ζ_u^(ℓ^h₀) = 1` and `v(ζ_u − 1) ≤ ρ` for every `u`. {lean lines 502-504}
5. With every coordinate replaced, the point is `(ζ_u − 1)_u`, so `v(P_i((ζ_u − 1)_u)) ≤ v(P_i(z_i)) + #σ δ ≤ v(P_i(z_i)) + ε` by step 3. {lean lines 505-509}

## About this proof
This is the case of one exponent: points with small coordinates can be moved to points `(ζ_u − 1)_u` made of roots of unity of `ℓ`-power order, at the cost of a little valuation. The work is in moving the coordinates (7.4.288), which replaces the coordinates in a set `S` at a loss of at most `#S δ` in each value, and needs the harmonic condition on `h₀` to do so. This proof only fixes the numbers. With `δ = min(ε, 1) / (s₀ + 2)`, at most `s₀` variables lose at most `min(ε, 1)` in all, which is at most `ε` and at most `1`. The `2` keeps `δ < 1` even for `s₀ = 0`. Then `h₀` comes from the divergence of the harmonic series, through the harmonic sum (7.4.271). Its user, 7.4.307, applies it with a smaller radius, to cover the first few powers of the roots at once.

## Not opened
- The proofs of moving the coordinates (7.4.288) and of the harmonic sum (7.4.271).
- The definitions of `ℤ̄_ℓ`, of the valuation `v` and of the radius exponents, beyond the words above.
