## What this proof uses
- Standing assumptions: data `D` for parameters `P`; a prime `ℓ` with `ι : ℂ ≃ ℚ̄_ℓ`; a twist `ϑ`, and `ψ` the `ℓ`-adic avatar of `ϑ⁻¹`; a descent pair `O` over the field `E` of the data, of rank `#r` with index set `r`; a group-algebra element `e₀`; a space `Z` of forms; `#GL(rt)` the order of `∏ GL_{rt}(𝔽_w)` (`rt = 5r_D²`), and `r_D` the rank bound of the data.
- The hypotheses: `ϑ` is a good twist, that is, auxiliary for the bad places with ramification at most `e′_ℓ`; `Z` is spanned by lift generators with Selmer length at most `e′_ℓ`.
- Denominators at most `exp β_D`: some operator `Λ` on `Z` with `|ι(det Λ)| ≥ exp(−dim Z · #r · β_D)` takes the projection to `Z` of each form integral at `ι` and orthogonal to the false lifts (next line) to a form integral at `ι` with integral pairings against forms integral above `ℓ`. {lean New.Selmer.DenominatorLe}
- Through denominators at most `exp β_D`, the false lifts: at each split place off the level, the forms in the orthogonal complement of `Z` and in the image of `e₀` that the Hecke polynomial at the lift's root kills; a form is orthogonal to the false lifts if it is orthogonal to them at every such place. {lean New.DescentPair.IsOrthogonalToFalseLifts}
- The clearing bound: `β_ℓ = loc_ℓ + (1 + 2t) e′_ℓ + e_ℓ + v_ℓ(#GL(rt))`, the local defect bound, the twist allowance, the error term and the valuation of `#GL(rt)`, per unit of rank; `t = 5 r_D`. {lean New.Selmer.clearingBound}
- The twist allowance: `e′_ℓ = (4f + 3) r_D v_ℓ(#GL(rt)) + 2^(−ℓ)`, the negligible number that bounds Selmer lengths, ramification and valuations of `L`-values of a good twist; `f` is the number of infinite places of `E`. {lean New.Selmer.twistError}
- The bad places: the places of `E` dividing `ℓ`, `p₀`, `p₁` or the level of the data. {lean New.Selmer.badPlaces}
- Auxiliary twists: the places of the twist's modulus `Q` have prime norm, they and their conjugates avoid the bad places, their conjugates are not in `Q`, and none lies above `ℓ`; `ψ` is anticyclotomic of modulus `Q`; for some choice of tame generators `σ`, the `ℓ`-adic valuations of `ψ(σ) − 1` sum to at most the given bound. {lean New.Selmer.IsAuxTwist}
- Lift generators, where they live: a lift generator is a form in `Z`. {lean New.Selmer.IsLiftGenerator}
- Their type: the form is in the range of the type projection for a type `c` in lift setting, and that range lies inside the image of `e₀`. {lean New.Selmer.IsLiftGenerator}
- What they lift: the form lifts a system of Hecke eigenvalues with a main summand, for a descent pair whose unitary character times that of `ϑ` is that of `O`, whose twist by `ψ` has a Selmer group with divisible coefficients of length at most `sel`. {lean New.Selmer.IsLiftGenerator}
- Through lift generators, a lift setting: among other conditions, the rank `#r` and the rank difference `t′` of `O` are odd, with `#r ≤ r_D` and `t′ ≤ t`. {lean New.Selmer.IsLiftSetting}
- The operator lemma: under the same hypotheses, some `Λ` on `Z` has `|ι(det Λ)| ≥ exp(−dim Z · #r · β_ℓ log ℓ)`, takes those projections to integral forms, and has integral pairings with forms integral above `ℓ`; steps 1-7 read its proof. {lean New.Selmer.exists_operator_det_clearingBound}
- Through the operator lemma, the eigenvalue bound: `sel + 2t′ ram + #r loc_ℓ + e_ℓ`, with `t′` the rank difference of `O`, `ram` the ramification and `sel` the Selmer lengths. {lean New.Selmer.liftValuationBound}
- Through the operator lemma, the budget: for `1 ≤ r′ ≤ r_D`, `t′ ≤ t` and `sel`, `ram ≤ e′_ℓ`, `sel + 2t′ ram + r′ loc_ℓ + e_ℓ + v_ℓ(#GL(rt)) ≤ r′ β_ℓ`. {lean New.Selmer.add_denominatorError_le_mul_clearingBound}
- Through the operator lemma, the bound for denominators: for a good twist with any bound on ramification, a finite Selmer bound `sel`, and `Z` spanned by lift generators for `sel`, some operator `Λ` on `Z` with eigenvalues of valuation at most the eigenvalue bound takes the projections of forms integral at `ι` and orthogonal to the false lifts to forms integral at `ι`. {lean New.Selmer.exists_operator_ellVal_le_liftValuationBound}
- Through the operator lemma, a determinant from eigenvalues: for an integer `K`, if `K ι(μ)` has valuation at most `B` for every eigenvalue `μ` of `Λ`, then `|ι(det(K Λ))| ≥ exp(−dim Z · B log ℓ)`. {lean New.Selmer.exp_le_norm_det_smul_of_ellVal_le}
- Through the operator lemma, integral pairings: for an `ℓ`-adic place `j`, if `A` is divisible by the orders of the stabilisers at the level subgroup `K`, `φ` is integral at the conjugate place and `φ'` at `j`, then `|j(A⟨φ, φ'⟩)| ≤ 1`. {lean New.LevelPlaces.LevelForm.norm_nsmul_inner_le_one}
- Through the operator lemma, the stabilisers: for index sets of the size the data allow, and a level subgroup `K` inside the standard level, the stabiliser of `gK` in the rational unitary group has order dividing `#GL(rt)`. {lean New.Data.card_classAut_dvd_chosenGroupOrder}

## Proof
1. If every lift generator is `0`, then `Z = 0`, and the identity serves: its determinant is `1` and every projection is `0`. {lean lines 1259-1271}
2. Otherwise take a nonzero generator; its type is in lift setting, so `1 ≤ #r ≤ r_D` and `t′ ≤ t`. {lean lines 1272-1275}
3. The budget: the eigenvalue bound at `sel = ram = e′_ℓ`, plus `v_ℓ(#GL(rt))`, is at most `#r · β_ℓ`. {lean lines 1276-1278}
4. The bound for denominators gives `Λ` with eigenvalues of valuation at most the eigenvalue bound and integral projections; the operator is `#GL(rt) Λ`. {lean lines 1279-1281}
5. Each eigenvalue of `#GL(rt) Λ` has valuation at most `v_ℓ(#GL(rt))` plus the eigenvalue bound, so at most `#r β_ℓ`; hence, by the determinant from eigenvalues with `K = #GL(rt)`, `|ι(det(#GL(rt) Λ))| ≥ exp(−dim Z · #r β_ℓ log ℓ)`. {lean lines 1282-1293}
6. An integer multiple of a form integral at `ι` is integral at `ι`, so `#GL(rt) Λ` keeps the projections integral. {lean lines 1294-1296}
7. For `y` integral at every place over `ℓ`, the pairing of `y` with `#GL(rt) Λ` of a projection is integral, because `#GL(rt)` is divisible by every stabiliser order at the level. {lean lines 1297-1305} {ai}
   This is where `#GL(rt)` is used: the pairing lemma asks for a multiplier divisible by the stabiliser orders at the level, and `#GL(rt)` is one; its cost `v_ℓ(#GL(rt))` is the last term of `β_ℓ`.
8. The theorem unpacks the operator lemma into the definition of denominators at most `exp(β_ℓ log ℓ)`. {lean lines 1328-1331}

## About this proof
This result bounds the denominators that appear when a form is projected onto the space `Z` spanned by lifts of Hecke eigenvalues, at a good twist. The bound is `exp(β_ℓ log ℓ)` per dimension and unit of rank, where `β_ℓ`, the clearing bound, adds the local defect, the twist allowance, an error term and the valuation of the group order `#GL(rt)`. The theorem's own proof is one call: it states the operator lemma in the form the next results use. The operator lemma does two things. It takes the operator from the bound for denominators, whose eigenvalues are controlled by Selmer lengths and ramification. Then it multiplies that operator by `#GL(rt)`, so that pairings with integral forms become integral; the price is `v_ℓ(#GL(rt))` in the bound. The depth is in the bound for denominators (7.3.423), which this proof does not open.

## Not opened
- The proof of the bound for denominators (7.3.423) and of the lemmas below it in the spine (7.3.420).
- The proofs of the budget, the determinant lemma, the pairing lemma and the stabiliser lemma.
- The definitions of the false lifts, the type projection and the Selmer length.
