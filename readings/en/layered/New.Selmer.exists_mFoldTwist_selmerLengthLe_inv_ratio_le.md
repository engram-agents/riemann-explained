## What this proof uses
- Standing assumptions: data `D`, with field `E`, rank `r`, `m` lifts and `f` infinite places of `E`; a prime `ℓ` with `ι : ℂ ≅ ℚ̄_ℓ`; finitely many `ℓ`-adic Galois representations `R_a` of rank `r` and `R′_b` of rank one; and the allowance `e′_ℓ = (4f + 3) r v_ℓ(#GL(rt)) + 2^(−ℓ)`, with `#GL(rt)` the order of `∏ GL_{rt}(𝔽_w)` over the residue fields at the chosen places. {lean New.Selmer.twistError}
- The hypotheses: each `R_a` and each `R′_b` is like a main summand, for some self-duality parameter `t_R` and some jumps `J`. {lean New.Selmer.IsMainSummandLike}
- The conclusion: there is an `m`-fold twist `τ` such that each power `ϑ = τ^j`, `1 ≤ j ≤ m`, with `ψ` the `ℓ`-adic avatar of `ϑ⁻¹`, satisfies the three clauses below. {lean New.Data.MFoldTwist}
- Clause 1: the modulus of `ϑ` is auxiliary for the bad places, the places dividing `ℓ p₀ p₁ N_D`, and `ψ` is anticyclotomic of that modulus with `Σ v_ℓ(ψ(σ_w) − 1) ≤ e′_ℓ` for some tame generators `σ_w` at its places. {lean New.Selmer.IsAuxTwist}
- Clause 2: for each `R_a` and each `R′_b` some element `γ` acts by a scalar `ζ` on a lattice in its twist by `ψ`, whose Selmer group with coefficients in `Frac(O)/O` (crystalline above `ℓ`, unramified off `ℓ p₀ p₁`, `Q`, `Q̄`, zero at `γ`) has length at most `e′_ℓ`, over all large `O`. {lean New.Selmer.HasDivisibleSelmerLengthLe}
- Clause 3: for each critical pair `(ν, z)` ramified exactly at the chosen places and each sign `s`, the inverse of the ratio `|L(z, (ν ϑ^s)⁻¹)| / |L(z, ν⁻¹)|` of partial `L`-values (Euler factors at the chosen places and their conjugates omitted, in the numerator also at `Q`, `Q̄`) has norm at most `ℓ^(e′_ℓ)` at `ι`. {lean New.Data.CriticalPair}
- The twisting theorem (7.4.363): for finitely many representations `R_i`, each like a main summand, there is an `m`-fold twist `τ` whose powers satisfy clauses 1 and 2 for every `R_i`, and give the ratios of clause 3 an `ℓ`-adic valuation at most `e′_ℓ`. {lean New.Selmer.exists_mFoldTwist_hasDivisibleSelmerLengthLe}
- From valuation to norm (7.4.353): if `ι(x)` has `ℓ`-adic valuation at most `c ≥ 0`, then `ι(x⁻¹)` has norm at most `ℓ^c`. {lean New.Selmer.norm_inv_le_exp_of_ellVal_le}

## Proof
1. Join the two families into one family indexed by `A ⊕ B`, of rank `r` on the left and rank one on the right; each member is like a main summand. {lean lines 391-398}
2. The twisting theorem gives an `m`-fold twist `τ`; for each power `ϑ = τ^j` it gives the auxiliary twist, the Selmer bound for each member and the valuation bound for each ratio. {lean lines 399-401}
3. Read clause 2 back on `A` and on `B`; for clause 3, a valuation at most `e′_ℓ` of the ratio gives its inverse a norm at most `ℓ^(e′_ℓ)`. {lean lines 402-403}

## About this proof
This is the twisting theorem in the form its user, the existence of twists with denominators bounded (7.1.18), needs: two families of main summands, of rank `r` and of rank one, and the `L`-value bound stated as a norm bound on the inverse ratio. The proof only joins the families into one and translates the valuation bound into a norm bound. The work, the choice of a twist that keeps every Selmer group short and every `L`-value ratio balanced at once, is in the twisting theorem (7.4.363).

## Not opened
- The proof of the twisting theorem (7.4.363).
- The definitions of the `m`-fold twists, the critical pairs, the main summands and the crystalline Selmer groups, beyond the words above.
