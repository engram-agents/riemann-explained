## What this proof uses
- Standing assumptions: parameters `P` and a tower exponent `s` (the field is `E_s`); a prime `p` with an embedding of `ℂ` in `ℂ_p`, not split in `K` (`χ_K(p) ≠ 1`).
- The exponent on one curve: some `ϖ` of valuation `ρ_p` gives `θ(ϖ z) = W exp(c_ϖ Ξ)` with `W`, `Ξ` integral, `Ξ(0) = 0` and `Ξ ≡ ∑ λ_{e j} (z^{p^e} z)^{p^j}` modulo `π_p` over `e ∈ I_p°`; for inert `p` the `λ_{e 0}` with odd `e` are units. {lean New.CMLattice.exists_exponent_tsum}
- Integral linear forms: for vectors `u_j` integral above `p`, the forms `u_j† z` have integral coefficients. {lean New.Parameters.norm_daggerForms_le_one}
- Integral series stay integral: a series in the `y(μ_i z)` with integral coefficients is integral at `ϖ z` when `v(ϖ) ≥ ρ_p`. {lean New.CMLattice.rescale_mem_range_of_mem_multiSeriesRing}
- Products of theta functions: if `θ(ϖ z) = W exp(κ Ξ)` with `W`, `Ξ` integral and `Ξ(0) = 0`, then for integral linear forms `μ_i`, `∏ θ(μ_i z)^{m_i}` at `ϖ z` is `∏ W(μ_i z)^{m_i}` times `exp(κ ∑ m_i Ξ(μ_i z))`. {lean New.CMLattice.rescale_thetaProd_eq_mul_expSubst}
- Frobenius is conjugation at the partner: for a resolution of the identity by vectors integral above `p`, `∑ m_j (u_j† z)^{p^e} (u_j† z)` is the coupling `Γ_e` modulo `π_p`, for `e ∈ I_p°`. {lean New.Parameters.piPrimeInt_dvd_sum_linearSeries_sub_coupling}
- Couplings add up: if `π ∣ p`, the series `L_i` have no constant term, `∑ m_i L_i^{p^e} L_i ≡ Γ_e` for `e ∈ S` and `Ξ ≡ ∑ λ_{e j}(z^{p^e} z)^{p^j}`, then `∑ m_i Ξ(L_i) ≡ ∑ λ_{e j} Γ_e^{p^j}` modulo `π`. {lean New.dvd_sum_subst_sub_couplingSum}
- The normal form from a congruence: `F(ϖ z) = W exp(c_ϖ Ξ)` with `W`, `Ξ` integral, `Ξ(0) = 0` and `Ξ ≡ Ξ₀` modulo a `π` with `‖c_ϖ π‖ ≤ p^{−1/(p−1)}` gives the normal form with `Ξ₀`. {lean New.HasNormalForm.of_dvd_sub}
- The size of `c_ϖ π_p`: for non-split `p` and `v(ϖ) = ρ_p`, `ϖ^{p+1} π_p / p` has valuation `1/(p−1)`. {lean New.Parameters.norm_pow_succ_div_mul_piPrimeInt}

## Proof
1. On one curve, take `ϖ`, `W`, `Ξ` and the `λ_{e j}` of the exponent theorem; they do not depend on the resolution `u`, which is fixed only afterwards. {lean lines 452-455}
2. The forms `u_j† z` are integral, so at `ϖ z` the theta product times `H` is an integral series times `exp(c_ϖ ∑_j m_j Ξ(u_j† z))`. {lean lines 456-467}
3. Modulo `π_p`, `∑_j m_j Ξ(u_j† z) ≡ ∑_{e, j} λ_{e j} Γ_e^{p^j}`, since each `∑ m_j (u_j† z)^{p^e} (u_j† z)` is the coupling `Γ_e`. {lean lines 468-471} {ai}
   This is the Galois step. At a place `τ` of `E`, raising to the power `p^e` is, modulo `π_p`, complex conjugation at the partner `τ' = −p^e τ`. In the sum over a resolution of the identity the products `(u† z)^{p^e} (u† z)` therefore collapse to `∑ z_{τ,c}^{p^e} z_{τ',c}`: each place is paired with its partner, and nothing else survives.
4. As `c_ϖ π_p` has valuation `1/(p − 1)`, the congruence suffices, and the product has the normal form. {lean lines 472-473}

## About this proof
This lemma takes the one-curve statement to many variables. The theta product `∏ θ(u_j† z)^{m_j}` along a resolution of the identity is, at `ϖ z`, integral apart from one exponential, and that exponential is built only from the couplings `Γ_e = ∑ z_{τ,c}^{p^e} z_{τ',c}` of each infinite place `τ` of `E` with its partner `τ' = −p^e τ`, for the partner exponents `e` (odd `e` at an inert prime). The reason is arithmetic: `p` acts on the places through `Gal(E/K) = (ℤ/q₁)ˣ`, and modulo `π_p` its `e`-th power at one place is complex conjugation at the place `−p^e τ`. How the count of jets uses this paired shape afterwards (changing directions so that the couplings are divisible, then Legendre) is the reader's own remark, not opened here. The constants `ϖ` and `λ_{e j}` come from the curve alone and are uniform in the resolution, which is how the same normal form serves the jet series and the resolution forms used later.

## Not opened
- The congruence `τ(α)^{p^e} ≡ conj(τ'(α))` modulo `π_p` for integers `α` of `E`.
- Why the sum over a resolution of the identity reduces to the coupling.
- The integrality of series in the `y(μ_i z)` at `ϖ z`.
