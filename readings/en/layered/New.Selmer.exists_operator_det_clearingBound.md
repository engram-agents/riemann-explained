## What this proof uses
- Standing assumptions: data `D`, with ranks `r_D`, `t_D`, `k`, parameter `m`, `n_m = k + m(t_D + 1)`, and `f` infinite places of `E`; a prime `ℓ` with `ιℓ : ℂ ≅ ℚ̄_ℓ` fixed; `v = v_ℓ`; `#GL(rt)` the chosen group order; a twist `ϑ`; a descent pair over `E` of rank `#r` and dimension `#n`, with rank difference `t′`; a group-algebra element `e₀`; and a space `Z` of forms.
- The chosen group order: `#GL(rt)` is the order of `∏ GL_{rt}(𝔽_w)` over the residue fields at the chosen places `w`, with `rt = r_D t_D`. {lean New.Data.chosenGroupOrder}
- The allowance: `e′_ℓ = (4f + 3) r_D v(#GL(rt)) + 2^(−ℓ)`, allowed for both the Selmer length and the ramification of a twist. {lean New.Selmer.twistError}
- The clearing bound: `β_ℓ = loc_ℓ + (1 + 2t_D) e′_ℓ + e_ℓ + v(#GL(rt))`, with `loc_ℓ` the local defect bound and `e_ℓ` the error term. {lean New.Selmer.clearingBound}
- The hypotheses: the `ℓ`-adic avatar of `ϑ⁻¹` is an auxiliary twist for the bad places, with modulus the places of `ϑ`, with ramification at most `e′_ℓ`, and `Z` is spanned by lift generators with Selmer length at most `e′_ℓ`. {lean New.Selmer.IsAuxTwist} {lean New.Selmer.IsLiftGenerator}
- The type of a generator: a lift generator has a type in lift setting for `ϑ`, whose rank `#r` is odd, so at least `1`, with `#r ≤ r_D`, `t′ ≤ t_D`, and dimension `#n ≤ 2 n_m`. {lean New.Selmer.IsLiftSetting} {lean New.Selmer.IsLiftSetting.card_le}
- The bound for denominators (7.3.423): with `ϑ` of ramification at most `ram` and `Z` spanned by lift generators of Selmer length at most a finite `sel`, an operator `Λ` on `Z` has eigenvalues of valuation at most `sel + 2t′ ram + #r loc_ℓ + e_ℓ`, and takes the projection to `Z` of each form integral at `ιℓ` and orthogonal to the false lifts to a form integral at `ιℓ`. {lean New.Selmer.exists_operator_ellVal_le_liftValuationBound} {lean New.Selmer.liftValuationBound}
- The budget (7.3.356): for `1 ≤ r′ ≤ r_D`, `t′ ≤ t_D` and `sel`, `ram` at most `e′_ℓ`, `sel + 2t′ ram + r′ loc_ℓ + e_ℓ + v(#GL(rt)) ≤ r′ β_ℓ`. {lean New.Selmer.add_denominatorError_le_mul_clearingBound}
- The determinant (7.3.424): for an integer `K`, if `v(K ιℓ(μ)) ≤ B` for every eigenvalue `μ` of `Λ`, then `|ιℓ(det(K Λ))| ≥ exp(−dim Z · B log ℓ)`. {lean New.Selmer.exp_le_norm_det_smul_of_ellVal_le}
- Valuations: `v(xy) ≤ v(x) + v(y)`, and `v(n)` is the `ℓ`-adic valuation of a nonzero natural number `n`. {lean New.ellVal_mul_le} {lean New.ellVal_natCast}
- Stabilisers (3.2.312): on a standard definite hermitian space of dimension at most `2 n_m`, at a level inside the standard one, every stabiliser in the rational unitary group has order dividing `#GL(rt)`. {lean New.Data.card_classAut_dvd_chosenGroupOrder} {lean New.levelOf_le_stdLevel}
- Integral pairings: if `A` is divisible by the orders of all stabilisers at the level, `φ` is integral at `j ∘ conj` and `φ′` at `j`, then `|j(A ⟨φ, φ′⟩)| ≤ 1`; here `j` is an `ℓ`-adic place of `ℂ` and `conj` is complex conjugation. {lean New.LevelPlaces.LevelForm.norm_nsmul_inner_le_one}
- The place of `ιℓ`: it is `ιℓ` followed by `ℚ̄_ℓ ⊆ ℂ_ℓ`. {lean New.PadicPlace.ιₚ_ofIso}

## Proof
1. If every lift generator is `0`, then `Z = 0` and the identity serves: its determinant is `1`, `dim Z = 0`, and both integrality claims hold trivially. {lean lines 1259-1271}
2. Otherwise some generator is nonzero; its type in lift setting gives `1 ≤ #r ≤ r_D` and `t′ ≤ t_D`; the budget gives `sel + 2t′ ram + #r loc_ℓ + e_ℓ + v(#GL(rt)) ≤ #r β_ℓ` at `sel = ram = e′_ℓ`. {lean lines 1272-1278}
3. Take `Λ` from the bound for denominators with `ram = sel = e′_ℓ`; the operator is `#GL(rt) Λ`. {lean lines 1279-1281}
4. Each eigenvalue `μ` of `Λ` has `v(#GL(rt) ιℓ(μ)) ≤ v(#GL(rt)) + v(ιℓ(μ)) ≤ #r β_ℓ` by the eigenvalue bound of step 3 and the budget of step 2, so, by the determinant with `K = #GL(rt)`, `|ιℓ(det(#GL(rt) Λ))| ≥ exp(−dim Z · #r β_ℓ log ℓ)`. {lean lines 1282-1293}
5. By step 3, `Λ(proj y′)` is integral at `ιℓ`, and so is its multiple by the integer `#GL(rt)`. {lean lines 1294-1296}
6. The type's bound `#n ≤ 2 n_m` puts the stabilisers' orders among the divisors of `#GL(rt)`; for `y` integral at every `ℓ`-adic place of `ℂ`, the pairing lemma at `ιℓ` makes `#GL(rt) ⟨y, Λ(proj y′)⟩` integral. {lean lines 1297-1305}

## About this proof
This is the bound for denominators in the form its user, the denominator bound (7.3.426), needs: one operator `Λ′ = #GL(rt) Λ` on the space of lifts, with a large determinant, `|ιℓ(det Λ′)| ≥ exp(−dim Z · #r β_ℓ log ℓ)`, that takes the projection to `Z` of every form integral at `ιℓ` and orthogonal to the false lifts to an integral form, whose pairings with forms integral at every `ℓ`-adic place are integral. The work is in the bound for denominators (7.3.423), whose reading is on main; this proof fixes its two allowances at `e′_ℓ`, so the eigenvalue bound becomes `#r β_ℓ` per eigenvalue after paying `v(#GL(rt))`, and multiplies by `#GL(rt)`. That factor costs only `v(#GL(rt))` in each eigenvalue, and it clears the denominators of the pairings, which are class sums weighted by `1/#stabiliser`, over finite stabilisers whose orders divide `#GL(rt)`.

## Not opened
- The proof of the bound for denominators (7.3.423), beyond its reading on main.
- The proofs of the budget (7.3.356), the determinant bound (7.3.424) and the stabiliser bound (3.2.312).
- The definitions of the local defect bound, the error term, lift generators and the false lifts, beyond the words above.
