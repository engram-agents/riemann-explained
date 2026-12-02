## What this proof uses
- Standing assumptions: the data, with CM field `E`; a prime `ℓ` with an isomorphism `ι` of `ℂ` with `ℚ̄_ℓ`; `v` the `ℓ`-adic valuation on `ℚ̄_ℓ`, with `v(ℓ) = 1`, truncated below at `0` and `∞` at `0`. {lean New.Selmer.exists_stickelbergerSystem_ellVal_ratio_le} {lean New.ellVal}
- Chosen places and ramified pairs: a place of `E` is chosen if it divides the fixed integer of norm `p₀ p₁`; a pair `(ν, z)` is ramified if the residue characters of `ν` are nontrivial exactly at the chosen places. {lean New.Data.IsChosen} {lean New.Data.CriticalPair.IsRamified}
- The bad places `S₀`: those dividing `ℓ p₀ p₁ N`, `N` the level. {lean New.Selmer.badPlaces}
- Stickelberger systems for `S₀` and a Galois element `g₀`: a continuous character `ϑ` unramified off `S₀` with `ϑ(g₀) ≠ 1`, a list of integer exponents, and for each finite set `Q` of places an element `Θ_Q` of the group ring of `Cl_Q` over `ℤ̄_ℓ`, with `1(Θ_∅) ≠ 0` and `ψ(Θ_Q)`, `ψ` from `U(1)` for `Q` (below), changing by Euler factors when a place is added to `Q` keeping it auxiliary for `S₀`. {lean New.Selmer.StickelbergerSystem} {lean New.Selmer.groupRingEval}
- The number of a system `Y`: `β_Y = v(1(Θ_∅)) + 2 k v(ϑ(g₀) − 1)`, `k` the number of exponents. {lean New.Selmer.StickelbergerSystem.β}
- Twists: a twist `ξ` is a tame character whose residue characters are nontrivial exactly at the places of its modulus `Q`; `Q` is auxiliary for `S₀` if each of its places has prime norm and neither it nor its conjugate lies in `S₀`, its conjugate also outside `Q`. {lean New.Data.Twist} {lean New.IsAuxiliary}
- From `U(1)`: the `ℓ`-adic Galois character `ψ` of `ξ⁻¹` comes from `U(1)` for `Q` if it is locally constant and `ψ(Art α) = η(α / ᾱ)` for every idele `α`, with `η` an idele class character of modulus `Q` trivial at the places above `ℓ` and their conjugates. {lean New.IsFromU1}
- The ratio: for a sign `s`, `r = |L(z, (ν ξ^s)⁻¹)| / |L(z, ν⁻¹)|`, both without Euler factors at the chosen places and their conjugates, the numerator also without those at `Q` and its conjugates. {lean New.Data.CriticalPair.ratio}
- The conclusion: for a ramified pair `(ν, z)`, a sign `s` and a chosen place `w` not above `ℓ`, `q_w` its norm and `g₀` its tame generator, some system `Y` for `S₀` and `g₀` has, for every twist `ξ` with `Q` auxiliary and `ψ` from `U(1)`, and every `u ∈ [0, ∞]`: if `v(ψ(Θ_Q)) ≤ β_Y + u`, then `v(ι(r)) ≤ 4 v(q_w − 1) + u`.
- The system and its norms (7.4.350): for such `w`, a ramified pair and a sign, some system `Y` for `S₀` and `g₀` has `β_Y ≤ v(1(Θ_∅)) + 4 v(q_w − 1)` and, for each such `ξ`, `‖ψ(Θ_Q)‖ = ‖1(Θ_∅)‖ ‖ι(r)‖^i`, where `i = 2` if `z = 1` and `i = 1` otherwise. {lean New.Selmer.exists_stickelbergerSystem_β_le_and_norm_eq}
- From norms to valuations (7.4.351): if `‖y‖ = ‖y₀‖ ‖b‖^i` with `y₀ ≠ 0`, `‖y₀‖ ≤ 1` and `i ≥ 1`, then `v(y) ≤ v(y₀) + u` gives `v(b) ≤ u`. {lean New.Selmer.ellVal_le_of_norm_eq_mul_pow}
- Integrality (7.4.209): `‖1(Θ_Q)‖ ≤ 1` for every `Q`, as `Θ_Q` has coefficients in `ℤ̄_ℓ`. {lean New.Selmer.StickelbergerSystem.norm_groupRingEval_one_element_le_one}

## Proof
1. Take the system `Y` of 7.4.350, with `β_Y ≤ v(1(Θ_∅)) + 4 v(q_w − 1)` and `‖ψ(Θ_Q)‖ = ‖1(Θ_∅)‖ ‖ι(r)‖^i` for each twist `ξ` as in the conclusion. {lean lines 403-403}
2. Given such `ξ` and `u` with `v(ψ(Θ_Q)) ≤ β_Y + u`, apply 7.4.351 with `y₀ = 1(Θ_∅)`, nonzero by the system and of norm at most `1` by integrality, `i ≥ 1` as `i` is `1` or `2`, and `u` replaced by `4 v(q_w − 1) + u`. {lean lines 404-405}
3. Its hypothesis `v(ψ(Θ_Q)) ≤ v(1(Θ_∅)) + (4 v(q_w − 1) + u)` follows from `v(ψ(Θ_Q)) ≤ β_Y + u` and the bound on `β_Y`. {lean lines 406-406}

## About this proof
This is the step from a norm identity to a valuation bound. The system of 7.4.350 ties the value of `ψ` at `Θ_Q` to the ratio `r` of `L`-values: `ψ(Θ_Q)` is `1(Θ_∅)` times `ι(r)^i` up to a unit. So if `ψ(Θ_Q)` is not much more divisible by `ℓ` than the number `β_Y` allows, neither is `ι(r)`. The cost is the gap between `β_Y` and `v(1(Θ_∅))`, at most `4 v(q_w − 1)`. The exponent `i` only helps: with `i = 2`, `ℓ = 5` and `ι(r) = 5`, the norm identity gives `v(ψ(Θ_Q)) = v(1(Θ_∅)) + 2`, so the hypothesis forces `4 v(q_w − 1) + u ≥ 2`, while `v(ι(r)) = 1`. The truncation of `v` at `0` covers the case `‖ι(r)‖ > 1`, where `v(ι(r)) = 0`. Its user is the twisting theorem (7.4.363), which absorbs the loss `4 v(q_w − 1)` into its allowance.

## Not opened
- The proofs of 7.4.350, 7.4.351 and 7.4.209.
- The definitions of the data, of `Cl_Q`, its group ring and the evaluation of a character on it, of the tame generator, of the Euler factors and of the partial `L`-functions, beyond the words above.
