## What this proof uses
- Standing assumptions: data `D` only.
- `m`-fold twists: an `m`-fold twist is a twist whose tame part `ψ` has `ψ_wⁿ` non-trivial at every place `w` of its modulus and every `1 ≤ n ≤ m`; its `j`-th power is again a twist.
- Pairs: `ι` runs over the pairs of a prime `ℓ` and an isomorphism `ι : ℂ ≃ ℚ̄_ℓ`, as in the 6.4.155 reading.
- The scale `x`: `x` is the length of the prime sum, the smallest scale of the data.
- Regular families, the target: a family `θ` is regular if the modulus of `θ ι` is prime to `ℓ`; for every `1 ≤ j ≤ m`, every ramified pair and each sign `s = ±1`, the inverse ratios of `L`-values at the `j`-th powers of `θ ι` form a family of height at most `x₁` (heights: below). {lean New.Data.IsRegularFamily}
- Its denominator clause: and, for `θ` to be regular, for every `j` some reals `γ_ℓ` with `Σ_ℓ γ_ℓ ≤ denominatorBudget` over every finite set of primes have, at each `ι` over `ℓ`, the denominator bounds of the `j`-th power of `θ ι` with `B_ℓ = γ_ℓ`. {lean New.Data.IsRegularFamily}
- A twist with few congruences at one prime: for every prime `ℓ` and every `ι : ℂ ≃ ℚ̄_ℓ` there is an `m`-fold twist `τ` with modulus prime to `ℓ` such that, for every `1 ≤ j ≤ m`, every ramified pair `p` and each sign `s`, the inverse ratio of `L`-values of `p` at `τ^j` has norm at most `exp(e′_ℓ log ℓ)` under `ι`. {lean New.Selmer.exists_mFoldTwist_hasDenominatorsLe}
- Its error: here `e′_ℓ = (4f + 3) r v_ℓ(#GL(rt)) + 2^(−ℓ)` and `#GL(rt)` is the order of `∏ GL_{rt}(𝔽_w)` over the residue fields at the chosen places, `t = 5r`. {lean New.Selmer.exists_mFoldTwist_hasDenominatorsLe}
- Its denominators: and, for this `τ`, for every `j` the denominator bounds of `τ^j` hold at `ι` with `B_ℓ = β_ℓ log ℓ + v_ℓ(h) log ℓ`, where `β_ℓ` is the clearing bound and `h` the number of classes of `U(1)` at the chosen level. {lean New.Selmer.exists_mFoldTwist_hasDenominatorsLe}
- Its order: ∀ ℓ ∀ ι ∃ τ. {lean New.Selmer.exists_mFoldTwist_hasDenominatorsLe}
- The errors are negligible: the `e′_ℓ` are nonnegative and `Σ_ℓ e′_ℓ log ℓ ≤ x^999` over every finite set of primes. {lean New.Selmer.isNegligible_twistError}
- The budget: over every finite set of primes, `Σ_ℓ (β_ℓ log ℓ + v_ℓ(h) log ℓ) ≤ denominatorBudget`. {lean New.Selmer.sum_clearingBound_add_padicValNat_le}
- Heights from pointwise bounds: if reals `u_ℓ` have sum at most `c` over every finite set of primes and `|ι(y_ι)| ≤ exp(u_ℓ)` for every `ι` over `ℓ`, then `y` has height at most `c`. {lean New.HeightLe.of_le}
- Through heights from pointwise bounds, heights: a family `y_ι` has height at most `c` as in the reading of the cost of one lift. {lean New.HeightLe}
- Comparing by logarithmic bounds: if `|F| ≤ exp l`, `exp l' ≤ G` and `l < l'`, then `F ≤ G`; the two bounds come from the recorded logarithmic bounds of the terms, and `l < l'` from the scale inequalities. Applied here, it yields `x^999 ≤ x₁`. {lean New.Data.le_of_hasLogBound}

## Proof
1. For each pair `ι` of a prime `ℓ` and an isomorphism `ℂ ≃ ℚ̄_ℓ`, the one-prime lemma gives an `m`-fold twist with modulus prime to `ℓ`, inverse ratios of norm at most `exp(e′_ℓ log ℓ)`, and denominator bounds with `B_ℓ = (β_ℓ + v_ℓ(h)) log ℓ`. {lean lines 519-526} {lean lines 482-484} {lean lines 39-40} {ai}
   Where the depth is, in the repository's words (the second and third Lean marks of this step): inside the one-prime lemma's proof, 'The twisting theorem gives a twist for whose powers all of them have short Selmer groups, and these bound the denominators'; and the file's note on the literature says 'It is known that denominators of projections to lifts give Selmer classes and that twisting lowers Selmer ranks'. I read these two comments, not the proofs they describe.
2. Choosing one such twist for each `ι` gives the family `θ`. {lean lines 527-527} {ai}
   The family is a free choice, one twist for each prime and each isomorphism: nothing ties `θ ι` to `θ ι′`. What makes it a family is only that the bounds at the different primes add up.
3. The errors add up to at most the second cut-off: `Σ_ℓ e′_ℓ log ℓ ≤ x^999 ≤ x₁` over every finite set of primes. {lean lines 528-530}
4. The family is regular: the moduli are prime to `ℓ` by step 1; the ratios have height at most `x₁` by steps 1 and 3 and heights from pointwise bounds; and for every `j` the reals `(β_ℓ + v_ℓ(h)) log ℓ` bound the denominators within the budget. {lean lines 531-535}

## About this proof
Twists with few congruences says that the data have a regular family of `m`-fold twists, one for each prime `ℓ` and isomorphism `ℂ ≃ ℚ̄_ℓ`, with modulus prime to `ℓ`: their first `m` powers have ratios of `L`-values of height at most `x₁` and denominators of the projections to lifts within the budget. The cost of one lift and, through it, Theorem C rest on such a family. The proof shown here only assembles: it takes the twist given at each prime by the one-prime lemma and checks that the local bounds sum to what the heights afford. The depth is in the one-prime lemma, which gives, at each prime separately, a twist whose first `m` powers have these bounds.

## Not opened
- The proof of the one-prime lemma (the twisting theorem, main summands, Selmer lengths, and how they bound the denominators).
- The proofs that the errors are negligible and that the clearing bounds and class numbers sum within the budget.
- Which recorded logarithmic bounds and which scale inequalities the automation used to give `x^999 ≤ x₁`.
