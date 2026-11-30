## What this proof uses
- Standing assumptions: a CM curve `C` for `K = ℚ(√−d)` and a prime `p` that does not split in `K` (`χ_K(p) ≠ 1`).
- Scaling the formal parameter: some `ϖ` of valuation `ρ_p` makes `Y = T(ϖ z)/ϖ` integral, with `Y − Y^{q_p} ≡ z` and `Y ≡ ∑_j z^{q_p^j}` modulo `π_p`. The proof writes `T(π_p z) = π_p T + b₁ T^{q_p} + ⋯` with a unit `b₁` and takes `ϖ^{q_p − 1} = −π_p/b₁`. {lean New.CMLattice.exists_scaled_formalParam}
- Splitting off the exponential: for `ϖ ≠ 0` of valuation at least `ρ_p`, `θ(ϖ z) = W exp(c_ϖ Ξ₁)` with `W` integral and `c_ϖ = ϖ^{p+1}/p`. {lean New.CMLattice.exists_rescale_theta_eq_mul_expSubst}
- No low terms: `Ξ₁` has no terms below the least positive degree `≡ p + 1` modulo `q_p − 1`. {lean New.CMLattice.coeff_exponentSeries_eq_zero_of_lt}
- The inert case: for inert `p` and such `ϖ` and `Y`, `Ξ₁` is integral and `Ξ₁ ≡ λ ∑_{e odd} ∑_j (z^{p^e} z)^{p^j}` modulo `p`, with `λ` a unit. {lean New.CMLattice.exists_eq_exponentSeries_dvd_sub_tsum_of_inert}
- The ramified case: for `p = d`, `Ξ₁` is integral and `Ξ₁ ≡ ∑_e ∑_j λ_{e j} (z^{p^e} z)^{p^j}` modulo `√−d`, with `λ_{0 0} = λ/2`, `λ_{0 j} = λ` for `j ≥ 1` and `λ_{e j} = 2λ` for `e ≥ 1`. {lean New.CMLattice.exists_exponentSeries_tsum_of_ramified}

## Proof
1. Choose `ϖ` of valuation `ρ_p` such that `Y = T(ϖ z)/ϖ` is integral and `Y ≡ ∑_j z^{q_p^j}` modulo `π_p`. {lean lines 710-711}
2. Split `θ(ϖ z) = W exp(c_ϖ Ξ₁)` with `W` integral and `c_ϖ = ϖ^{p+1}/p`. {lean lines 712-714} {ai}
   By the file's outline, `Ξ₁ = −g^♭(ϖ z)/c_ϖ`, where `g^♭` is the part of `g = −log θ` in the degrees `≡ p + 1` modulo `q_p − 1`, isolated by averaging over the `(q_p − 1)`-th roots of unity. The whole failure of `θ(ϖ z)` to be integral sits in this one exponential.
3. `Ξ₁` has no constant term, since it has no terms below the least positive degree `≡ p + 1` modulo `q_p − 1`. {lean lines 715-718}
4. If `p = d`, every `e` is a partner exponent, and `Ξ₁` is integral and congruent modulo `√−d` to `∑_{e, j} λ_{e j} (z^{p^e} z)^{p^j}` with `λ_{0 0} = λ/2`, `λ_{0 j} = λ`, `λ_{e j} = 2λ`. {lean lines 720-737}
5. If `p` is inert, the partner exponents are the odd `e`, and `Ξ₁` is integral and congruent modulo `p` to `λ ∑_{e odd} ∑_j (z^{p^e} z)^{p^j}` with `λ` a unit. {lean lines 738-747} {ai}
   Why couplings with odd `e`: modulo `p`, `Ξ₁ ≡ λ Y^{p+1}` (step 3 of the file's outline), and `Y ≡ ∑_i z^{p^{2i}}`, so `Y^p ≡ ∑_i z^{p^{2i+1}}`. The product `Y^p · Y` is a sum of `z^{p^{2i+1}} z^{p^{2k}}`; taking out the smaller power gives `(z^{p^e} z)^{p^j}` with `e = |2i + 1 − 2k|` odd, each pair `(e, j)` once.

## About this proof
At a prime `p` that does not split in `K = ℚ(√−d)`, the formal parameter of the CM curve, scaled by a `ϖ` of valuation `ρ_p` (`1/(p² − 1)` for inert `p`), becomes modulo `π_p` a Frobenius orbit `Y ≡ z + z^{q_p} + z^{q_p²} + ⋯`. The Frobenius congruence, `θ(π_p z)/θ(z)^{q_p} ≡ 1` modulo `π_p`, gives a functional equation for the part of `−log θ` in degrees `≡ p + 1` (the outline in the file's header; its steps are not opened here), solved degree by degree: `Ξ₁ ≡ λ Y^{p+1}` at an inert prime and `Ξ₁ ≡ λ (Y² − z²/2)` at `p = d`. So `θ(ϖ z)` is integral except for one exponential `exp(c_ϖ Ξ₁)`. By a separate lemma (the reader's own pointer, not opened here), `c_ϖ π_p` has valuation exactly `1/(p − 1)`, the radius of the `p`-adic exponential, so an error in the exponent that is divisible by `π_p` costs only an integral factor. Modulo `π_p`, `Ξ₁` is built from couplings `z^{p^e} z` with `e` in the partner exponents. The normal form of products of theta functions is assembled from this statement curve by curve. Earlier bounds for one curve at inert primes exist and are not used (the file cites Bannai–Kobayashi, Bannai–Kobayashi–Yasuda and Fujiwara).

## Not opened
- The Frobenius congruence `θ(π_p z)/θ(z)^{q_p} ≡ 1` modulo `π_p`.
- The averaging over roots of unity and the degree-by-degree solution of the functional equation.
- Why `λ` is a unit at an inert prime, through the coefficient of `z^{p−1}` in `x`.
- How the products of theta functions over several places get the normal form.
