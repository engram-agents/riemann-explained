## What this proof uses
- Standing assumptions: admissible data `D`; a prime `ℓ` and an isomorphism `ι : ℂ ≃ ℚ̄_ℓ`; `r` the rank of the space `W_m`, `f` the number of infinite places, `m` the number of lifts. `e′_ℓ = (4f + 3) r v_ℓ(#GL(rt)) + 2^(−ℓ)`, with `#GL(rt)` the order of `∏ GL_{rt}(𝔽_w)` over the residue fields at the chosen places, `t = 5r`, and `β_ℓ` is the clearing bound.
- An `m`-fold twist: a twist whose tame part has nontrivial powers up to `m` at each place of its modulus `Q`; `τ^j` is its `j`-th power, a twist again. {lean New.Data.MFoldTwist}
- Denominators within `B_ℓ` at `ι` for a twist `ϑ` and a lift `j`, first clause: an operator on the space `Z` of lifts from `W_j`, with determinant of norm at least `exp(−(dim Z) r B_ℓ)` at `ι`, clears the denominators of the projection to `Z`. {lean New.Data.HasDenominatorsLe}
- Its second clause: for each main pair for `j` and two test forms (integral above `ℓ`, orthogonal to the false lifts), the inner product of their projections to the line of the lift of the constant function has norm at most `exp B_ℓ` at `ι`. {lean New.Data.HasDenominatorsLe}
- Main summands for the lifts: for every Hecke eigensystem `q` of nonzero good forms on `W_m` and every lift `1 ≤ j ≤ m`, some `r`-dimensional `ℓ`-adic Galois representation of the field is a main summand for the `j`-th descent pair of the trivial twist and `q`. {lean New.Selmer.exists_isMainSummand_descentPair}
- Main summands for the main pairs: for each main pair `(p, j)`, some rank-one `ℓ`-adic representation is a main summand for the untwisted lift of `p` and the constant eigensystem `1`. {lean New.Selmer.exists_isMainSummand_mainPair}
- Finitely many critical pairs (2.2.147): there are only finitely many critical pairs; a main pair is a critical pair together with a lift index `1 ≤ j ≤ m` (and further conditions), so the main pairs are finitely many too. {lean New.Data.finite_criticalPair}
- The twisting theorem: for finitely many representations, each like a main summand, there is an `m`-fold twist `τ` such that every power `ϑ = τ^j`, `1 ≤ j ≤ m`, has three properties at `ι` and `e′_ℓ`. {lean New.Selmer.exists_mFoldTwist_selmerLengthLe_inv_ratio_le}
- Its three properties: the modulus of `ϑ` is auxiliary for the bad places with ramification at most `e′_ℓ`; each given representation twisted by `ϑ⁻¹` has a Selmer group with divisible coefficients of length at most `e′_ℓ`; and for each ramified pair and sign `s`, `|ι(ratio(ϑ, s)⁻¹)| ≤ exp(e′_ℓ log ℓ)`. Order: ∃ τ ∀ j. {lean New.Selmer.exists_mFoldTwist_selmerLengthLe_inv_ratio_le}
- An auxiliary modulus avoids `ℓ`: `ℓ` is prime to the norm of the modulus. {lean New.Selmer.coprime_prod_q_of_isAuxiliary}
- Denominator for the space of lifts: for a twist `ϑ` with an auxiliary modulus and ramification at most `e′_ℓ`, and main summands for the lifts whose twists by `ϑ⁻¹` have short Selmer groups, the projection to the lifts `Z` for `ϑ` and `j` has denominator at most `ℓ^(β_ℓ)` per dimension and row. {lean New.Selmer.denominatorLe_range_goodLift}
- Denominator for the line of a main pair: under the same conditions on `ϑ`, with a main summand for the untwisted lift of a main pair whose twist by `ϑ⁻¹` has a short Selmer group, the projection to the line of the lifted form has denominator at most `ℓ^(β_ℓ)`. {lean New.Selmer.denominatorLe_span_trivialLift}
- A denominator bound clears the projection with any larger `B_ℓ`. {lean New.Selmer.DenominatorLe.clearsProjection}
- No stabilisers: the stabilisers of `U(1)` at the chosen level are trivial. {lean New.Data.classAut_eq_bot_of_le_chosenLevel}
- The inner product on a line: if the projection to the line of the lifted form has denominator at most `exp β_D` and the stabilisers are trivial, two test forms have projections whose inner product has norm at most `exp β_D` times the `ℓ`-part of the class number of `U(1)` at the chosen level. {lean New.Selmer.DenominatorLe.norm_inner_starProjection_le}

## Proof
1. The Hecke eigensystems of nonzero good forms on `W_m` form a finite set. {lean lines 485-487}
2. For each lift `j` and each such eigensystem, choose a main summand of rank `r`; for each main pair, choose a rank-one main summand. {lean lines 488-492}
3. These representations are finitely many: `m` lifts times finitely many eigensystems, and one for each main pair, finitely many as critical pairs are (2.2.147). The twisting theorem, for them, gives an `m`-fold twist `τ` with the three properties for every power `τ^j`. {lean lines 493-496}
4. The modulus of `τ` is auxiliary, so it avoids `ℓ`: `ℓ` is prime to the norm of the modulus. {lean lines 497-499}
5. For each `j`, the short Selmer groups of the main summands for the lifts give the denominator for the space of lifts for `τ^j`: at most `ℓ^(β_ℓ)` per dimension and row. {lean lines 500-503}
6. The stabilisers of `U(1)` at the chosen level are trivial. {lean lines 504-506}
7. So `τ` has the three stated properties, the ratio bound being the twisting theorem's third property. {lean lines 507-507}
8. For each `j`, the denominators are within `B_ℓ = (β_ℓ + v_ℓ(h)) log ℓ`, `h` the class number of `U(1)` at the chosen level. {lean lines 508-512}
   1. The projection to the lifts is cleared with this `B_ℓ`, which is at least `β_ℓ log ℓ`. {lean lines 508-508}
   2. For a main pair, the denominator for its line and the trivial stabilisers bound the inner product of two test forms by `exp(β_ℓ log ℓ)` times the `ℓ`-part of `h`, that is `exp B_ℓ`. {lean lines 509-512}

## About this proof
A twist with few congruences at one prime says that for a prime `ℓ` and `ι : ℂ ≃ ℚ̄_ℓ` there is an `m`-fold twist `τ` whose modulus is prime to `ℓ`, whose powers `τ^j` have inverse ratios of `L`-values of norm at most `exp(e′_ℓ log ℓ)` at `ι`, and whose powers have denominators within `B_ℓ = (β_ℓ + v_ℓ(h)) log ℓ`. Order: ∃ τ, then ∀ j. The proof attaches Galois representations to the finitely many objects that matter (one for each lift and good eigensystem, one for each main pair), and asks one twisting theorem for a twist that makes all their Selmer groups short at once and keeps the ratios small. Short Selmer groups then bound the denominators of the projections to the lifts and to the lines of the main pairs. The `v_ℓ(h) log ℓ` term is the class number of `U(1)` entering the inner product on a line. The depth sits in the existence of the main summands (Galois representations attached to eigensystems), in the twisting theorem, and in the step from short Selmer groups to denominators.

## Not opened
- The construction of the main summands (the Galois representations attached to the eigensystems).
- The proof of the twisting theorem.
- The proofs that short Selmer groups bound the denominators.
- The definitions of the clearing bound, of an auxiliary modulus, and of a main summand beyond the words used here.
