## What this proof uses
- Standing assumptions: parameters `P` fixing the prime `d` of `K = ℚ(√−d)`; a level `s`, whose field has `f` infinite places `τ`; a prime `p` with an embedding of `ℂ` in `ℂ_p`; finite index sets `n` and `n′`, with `R` the number of rows `n′`; for each `k` in `I_p°` (the odd numbers, all numbers if `p = d`), the partner `pr_k τ` of a place `τ`. {lean New.Parameters.Φ} {lean New.Parameters.partner} {lean New.partnerExponents}
- The hypotheses: `p` does not split in `K`; `|ϖ| = p^(−ρ_p)`; `F` has the normal form for `I_p°` and the partners, with `ϖ` and integral coefficients `c`; `S` is a set of places, and the charges `p^(w_τ(h, b))` satisfy the condition below.
- The charge condition: for `k ∈ I_p°`, a place `τ` with partner `τ′ = pr_k τ`, a height `h` and a row `b`, if `D_τ(1) ≠ 0`, `D_(τ′)(h) ≠ 0`, and `τ ∈ S` or (`h = 1` and `τ′ ∈ S`), then `w_τ(1, b) ≠ 0` or `w_(τ′)(h, b) ≠ 0`.
- The conclusion (2.1.90): with `B` the boxes of `D` in columns of height below `R`, `D°` and `B°` as below, and `W` the charge sum of `w` on `i′`, the jet `J` of `F` along `P_y` has `|J| ≤ p^(W − E)`, where `E = pred(D°) + γ_p (B − B°) − f R³ (1 + log_p max(B, 1))`. {lean New.Parameters.norm_jet_minorProd_le_of_charges}
- Diagrams and fillings: `D_τ(h)` is the number of columns of height `h` at `τ`; the filling `i′` puts a row into each box; with integral matrices `y_τ`, `P_y` is the product over the columns of the minor of `z_τ y_τ` on the column's rows and the first `h` columns, `h` its height. {lean New.minorProd}
- The normal form: `F(ϖ z)` is an integral series times the exponential of `ϖ^(p+1)/p` times a combination, with the coefficients `c`, of the powers `Γ_k^(p^j)` of the couplings `Γ_k` of the places with their partners. {lean New.HasNormalForm}
- The numbers: `v(π_p)` is `1`, or `1/2` if `p = d`; `ρ_p = v(π_p) / (q_p − 1)`, `q_p` the norm of a prime above `p`; `γ_p = 1/(p − 1) − ρ_p`. {lean New.piPrimeValuation} {lean New.varpiValuation} {lean New.gammaPrime}
- The erased diagrams: `D°` is `D` without its columns of height one at the places of `S`, and `B°` its boxes in columns of height below `R`; `pred(D°)` is the predicted divisibility of `D°` at `p`. {lean New.eraseHeightOne} {lean New.predictedDivisibility}
- Charges (2.1.69): `w` is a charge exponent for `S` and a partner map if, whenever `τ ∈ S` or (`h = 1` and the partner of `τ` is in `S`), `w_τ(1, b)` or `w` at the partner, `h` and `b` is not `0`, for every `τ`, `h`, `b`. {lean New.IsChargeExponent}
- The charge sum: `W` is the sum of `w_τ(h, b)` over the boxes of columns of height below `R`, `b` the row the filling puts in the box (2.1.72: it depends only on `w` at the heights `h` with `D_τ(h) ≠ 0`). {lean New.fillingCharge} {lean New.fillingCharge_congr}
- The count with charges (2.1.89): under the same hypotheses, but with `w` a charge exponent for `S` and every `pr_k`, `k ∈ I_p°`, the jet has `|J| ≤ p^(W − E′)`, with `E′ = γ_p B − v(π_p) Δ − f R³ (⌊log_p B⌋ + 1)`. {lean New.Parameters.norm_jet_minorProd_le_of_isChargeExponent}
- The deduction: `Δ` is the sum, over the places `τ` and the `k ∈ I_p°` with `k ≤ ⌊log_p B⌋`, of the deduction term of `τ` and `pr_k τ` at `k` for the marked set `S`. {lean New.deductionTerm}
- The deduction bound (2.1.88): for any `k₀`, `v(π_p)` times the sum of these terms over the `k ≤ k₀` in `I_p°` is at most `γ_p B° − pred(D°)`. {lean New.mul_sum_deductionTerm_le}

## Proof
1. Let `R` be the number of rows and `B` the number of boxes of `D` in columns of height below `R`. {lean lines 671-677}
2. Let `w′` be `w` at the heights that occur in `D_τ` and `1` at the heights that do not. {lean lines 678-679}
3. For each `k ∈ I_p°`, `w′` is a charge exponent for `S` and `pr_k`: if both heights occur this is the hypothesis, and otherwise the charge of the missing height is `1`. {lean lines 680-681}
4. The error is at most the one asked for: `f R³ (⌊log_p B⌋ + 1) ≤ f R³ (1 + log_p max(B, 1))`. {lean lines 682-684}
5. Apply 2.1.89 to `w′`; as `p ≥ 1`, it suffices to compare the exponents. {lean lines 685-686}
6. The charge sums of `w′` and `w` agree by 2.1.72, since `w′ = w` at the heights that occur. {lean lines 687-687}
7. The deduction bound with `k₀ = ⌊log_p B⌋` gives `v(π_p) Δ ≤ γ_p B° − pred(D°)`, so `E′ ≥ E` by step 4. {lean lines 688-688}

## About this proof
This turns the count with charges (2.1.89) into the form its users need. Two things change. First, the charges are asked for only where both heights occur: a charge at a height with no columns never enters the charge sum, because the filling puts no row there, so it can be set to `1` for free. Second, the deduction, which 2.1.89 leaves as a sum of terms cut at `⌊log_p B⌋`, is bounded once and for all by the predicted divisibility of the erased diagrams. What erasing costs is `γ_p` per erased box counted in `B` (none if `R = 1`, as only heights below `R` count): `γ_p B` becomes `γ_p B° + γ_p (B − B°)`, and only the first part is set against the deduction. The floor of `log_p B` is then traded for the real `log_p max(B, 1)`. Its users are 2.1.91, the count from the normal form alone, and 2.4.183, the bound on Schur jets with charges.

## Not opened
- The proofs of 2.1.89, 2.1.88 and 2.1.72.
- The definitions of the jet, the normal form's couplings, the deduction term and the predicted divisibility, beyond the words above.
