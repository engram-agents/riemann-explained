## What this proof uses
- Standing assumptions: a prime `p`; `π` in the integers of `ℂ_p` dividing `p`; finite sets `Φ` of places and `n` of directions, a map `pr e : Φ → Φ` for each `e`, a finite set `S` of exponents, `N`, exponents `κ`, a set of marked places, and points `y` with integral coordinates.
- Roots of `π`: the integers of `ℂ_p` are absolutely integrally closed, so `π` has a `p^e`-th root for every `e`. {lean New.Variety.IsAbsIntegrallyClosed.exists_pow_eq}
- A choice of congruences: for a place `σ`, its partner `σ'` and `e`, the rows of each height get congruences on their pairing with direction `0` at the other place, on each entry, or both, so that every non-exempt pair of heights is covered. Its cost, counting congruences at `σ` with weight `1/p^e`, is the deduction term. {lean New.exists_congruenceChoice_cost_eq_and_covers}
- Imposing congruences on one matrix: for finitely many linear forms with moduli `α_i`, some square `g` has determinant dividing `∏ α_i` and each `α_i` dividing its form on every row of `g`. {lean New.exists_det_dvd_prod_and_dvd_mulVec}
- Additivity of Frobenius: if `π ∣ p`, `root x` is a `p^e`-th root of `x` for each `x`, and `root π` divides `∑ root(y'_a) β_a`, then `π` divides `∑ β_a^{p^e} y'_a`. {lean New.dvd_sum_pow_mul_of_root_dvd}
- The total modulus: the product of all moduli over places, heights and columns has norm `‖π‖` to the sum over `e` and `σ` of the costs. {lean New.norm_rpow_sum_cost_eq_prod_congruenceModulus}
- Divisibility as a norm: in the integers of `ℂ_p`, `x ∣ y` exactly when `‖y‖ ≤ ‖x‖`. {lean New.dvd_iff_norm_le}

## Proof
1. Take `p^e`-th roots `r_e` of `π`, and for each `e ∈ S` and place `σ` a choice of congruences whose cost is the deduction term and which covers every non-exempt pair of heights. {lean lines 370-380}
2. For each place `τ` and height `h`, impose all chosen congruences on the rows of one matrix `g τ h`: modulo `r_e` on the side `σ`, modulo `π` on the side of the partner. Such a matrix exists with determinant dividing the product of the moduli. {lean lines 381-391}
3. A non-exempt pairing `∑ β_a^{p^e} β'_a` of new directions at `τ` and at its partner is divisible by `π`, in each of the four ways a choice can cover the pair. {lean lines 392-437} {ai}
   The cheap side is `τ`, the one that is raised to the power `p^e`. A congruence on the form `∑ root(y'_a) β_a` modulo the root `r_e`, whose valuation is only `v(π)/p^e`, already gives `π ∣ ∑ β_a^{p^e} y'_a`, because `x ↦ x^{p^e}` is additive modulo `p`. On the partner's side a congruence costs the full `v(π)`. Which side pays is decided by height class, by the two minima in the deduction term.
4. The cost: each `det g τ h` divides the product of its moduli, and the moduli together have norm `‖π‖` to the sum of the deduction terms. {lean lines 438-445}

## About this proof
This lemma is the linear algebra under the count of jets. The couplings `Γ_e = ∑ z_{τ,c}^{p^e} z_{τ',c}` of a place with its partner must be divisible by `π_p` after a change of directions, and the price is paid in the determinants of the change. That this lemma is the step that makes them divisible is the reader's own link: the lemma itself is abstract, about places, a self-map of them and directions. Divisibility can be bought on either side of a pairing. On the side of `τ`, raised to the power `p^e`, a congruence modulo a `p^e`-th root of `π` is enough, by additivity of Frobenius, and costs `v(π)/p^e`; on the partner's side it costs `v(π)`. The deduction term `min(t_σ/p^e, r_{σ'} + t_{σ'}) + r_σ/p^e + min(B_σ/p^e, B_{σ'})` counts the cost of the choice. Here `t` is the number of columns of height one (zero at a marked place), `r` that of the other columns and `B` that of their boxes, and the primed letters refer to `σ'`. The term `r_σ/p^e` is always paid; the two minima are the cheaper side for the height-one columns and for the boxes. That one matrix can carry all congruences at once, with determinant dividing the product of the moduli, is a separate lemma over the valuation ring, not opened here.

## Not opened
- The choice of congruences and its cost.
- The existence of one matrix carrying all congruences, with the determinant bound.
- Why the product of the moduli has the stated norm.
