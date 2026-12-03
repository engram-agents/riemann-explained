## What this proof uses
- Standing assumptions: a CM lattice `C` for a prime `d ≡ 7 mod 8`; a prime `p` with `ℂ_p` and its valuation `v`; finite sets `J` and `Φ`, and a subset `Φ₀` of `Φ`; linear forms `μ_i` and multiplicities `m_i` for `i ∈ J`; and `Θ = ∏_i θ(μ_i z)^(m_i)`, the theta product. {lean New.CMLattice.leastValLE_partnerDegree_of_isCouplingFamily} {lean New.CMLattice.thetaProd}
- The hypotheses: `p > 2` is inert in `K = ℚ(√−d)`, that is `χ_K(p) = −1`; each `μ_i` is integral; `‖ϖ‖ = p^(−ρ_p)`; `Θ` has the normal form at `ϖ` for the exponents `I_p°`; and `l_(s,0)` is a unit for odd `s`. {lean New.chiK} {lean New.partnerExponents} {lean New.varpiValuation}
- The normal form (2.1.27): `Θ(ϖ z) = W exp(η Ξ)` with `η = ϖ^(p+1)/p`, `W` integral, and `Ξ = Σ_s Σ_b l_(s,b) Γ_s^(p^b)` over `s ∈ I_p°`, `Γ_s` the sum of all `z_τ^(p^s) z_(pr_s τ)`. At inert `p` the exponents `I_p°` are the odd numbers. {lean New.HasNormalForm} {lean New.couplingSum}
- A coupling family: odd exponents `e_τ` for `τ ∈ Φ₀`, with partners `τ⁺ = pr_(e_τ) τ`, each coupling `z_τ^(p^(e_τ)) z_(τ⁺)` of strictly lowest degree among the `z_(τ₁)^(p^s) z_(τ⁺)` with `τ₁ ∈ Φ₀`, `s` odd and `pr_s τ₁ = τ⁺`. {lean New.IsCouplingFamily}
- The degrees (2.5.58, 2.5.59): for whole numbers `j_τ`, `ν′` is the degree of `∏_(τ∈Φ₀) z_τ^(p^(e_τ) j_τ)` and `ν″` that of `∏_(τ∈Φ₀) z_(τ⁺)^(j_τ)`; `ν = ν′ + ν″`, `|ν|` is its total degree, and `|j| = Σ_(τ∈Φ₀) j_τ`. {lean New.powerDegree} {lean New.partnerDegree}
- The least valuation (2.5.38): `val₆(ν) ≤ r` means that some coefficient of some product `∏_c (H_c Θ)(z_c)` over six copies `z_c` of the variables, of degrees `α_c` with `Σ_c α_c = ν`, has valuation at most `r`, the `H_c` integral series in the `y(μ_i z)`. {lean New.CMLattice.LeastValLE} {lean New.CMLattice.multiSeriesRing}
- The substitutions (2.5.25, 2.5.74, 2.5.75): `copySubst b` puts `Σ_k b_k z_k` for `z`, in copies `z_k`; `couplingSubst δ` puts `z_0 = δ_0 z′ + z″` and `z_c = δ_c z′` for `c ≠ 0`, with integral coefficients if the `δ_c` are integral. {lean New.copySubst} {lean New.couplingSubst} {lean New.norm_couplingSubst_le_one}
- The pair exponent (2.5.68, 2.5.69): the monomial `z′^ν′ z″^ν″` in two copies; identifying the copies sends it to `z^ν`, so its total degree is `|ν|`. {lean New.pairExponent} {lean New.mapDomain_fst_pairExponent}
- The unit (2.5.84, 2.1.33): `Ξ` has no constant term, so `W` is a unit, its constant term being `Θ(0) = 1`. {lean New.CMLattice.isUnit_of_rescale_thetaProd_eq} {lean New.constantCoeff_couplingSum}
- The size of `η` (2.5.82, 2.5.83): at inert `p` with `v(ϖ) = ρ_p = 1/(p² − 1)`, `v(η) = 1/(p − 1) − 1`, which is negative as `p > 2`. {lean New.CMLattice.norm_pow_div_of_inert} {lean New.CMLattice.one_lt_norm_pow_div_of_inert}
- Six copies (2.5.85): for integral `μ_i` and `v(ϖ) ≥ ρ_p` there are six integral `δ_c` with `δ_0 = 1` such that `∏_c Θ(δ_c ϖ z) = U` is integral with constant term `1`. {lean New.CMLattice.exists_prod_rescale_rescale_thetaProd_eq}
- The coefficient (2.5.80): for a coupling family, `F = W exp(η Ξ)` with `W` a unit, `l_(s,0)` units, `v(η) < 0`, `δ_0 = 1` and `∏_c F(δ_c z)` integral with constant term `1`, the coefficient of `z′^ν′ z″^ν″` in `∏_c F` under `couplingSubst δ` has valuation `|j| v(η) − v(ν″!)`. {lean New.IsCouplingFamily.norm_coeff_pairExponent}
- Scaling (2.5.77): scaling the variables by `ϖ` in each factor of `∏_c F(Σ_k A_(c,k) z_k)` multiplies the coefficient of `z^γ` by `ϖ^|γ|`. {lean New.coeff_prod_copySubst_rescale}
- From one coefficient (2.5.44): if, after an integral substitution `z_c = Σ_k A_(c,k) z′_k` in `∏_c (H_c Θ)(z_c)` with each `H_c` in the ring, the coefficient of `z′^γ` has valuation at most `r`, then `val_n(ν) ≤ r` for the `ν` that adds up the copies in `γ`. {lean New.CMLattice.leastValLE_of_copySubst}
- Norms: a nonzero whole number `n` has `|n| = p^(−v(n))` in `ℂ_p`, so `|ν″!| = p^(−v(ν″!))` for `ν″! = ∏_u (ν″_u)!`. {lean New.norm_natCast_eq_inv_pow_padicValNat}

## Proof
1. At inert `p` the exponents of the normal form are the odd numbers, so `Θ(ϖ z) = W exp(η Ξ)` with `η = ϖ^(p+1)/p` and `Ξ` the coupling sum over odd `s`. {lean lines 517-526}
2. `W` is a unit, as `Ξ` has no constant term (2.5.84), and `v(η) = 1/(p − 1) − 1` (2.5.82). {lean lines 527-529}
3. Six copies (2.5.85) give integral `δ_c`, `δ_0 = 1`, with `∏_c Θ(δ_c ϖ z) = U` integral of constant term `1`. {lean lines 530-535}
4. As `v(η) < 0` (2.5.83), the coefficient (2.5.80) applies to `F = Θ(ϖ z)`: under `z_0 = z′ + z″`, `z_c = δ_c z′`, the coefficient of `z′^ν′ z″^ν″` in `∏_c Θ(ϖ z_c)` has valuation `|j| v(η) − v(ν″!)`. {lean lines 536-540}
5. That monomial has total degree `|ν|`, so undoing the scaling by `ϖ` (2.5.77) lowers the valuation by `ρ_p |ν|`: in `∏_c Θ(z_c)` the coefficient has valuation `|j|/(p − 1) − |j| − v(ν″!) − ρ_p |ν|`. {lean lines 541-557}
6. The substitution is integral, so with every `H_c = 1`, 2.5.44 gives `val₆(ν) ≤ |j|/(p − 1) − |j| − ρ_p |ν| − v(ν″!)`. {lean lines 558-564}

## About this proof
This is where the bound on `val₆` is actually computed. The normal form writes `Θ(ϖ z)` as a unit times `exp(η Ξ)`, and the coefficient lemma (2.5.80) reads off one coefficient of a product of six copies exactly: the couplings of the family each contribute one factor `η`, and the partner variables cost `v(ν″!)`. The six copies and the split `z_0 = z′ + z″` are there so that the product stays integral with constant term `1`, which 2.5.80 needs. Undoing the scaling by `ϖ` then costs `ρ_p` per unit of total degree, and at an inert prime `v(η) = 1/(p − 1) − 1`, which gives the bound. Its user, 2.5.87, turns it into `val₆(ν) ≤ −|j|` and a bound by `γ_p |ν|`.

## Not opened
- The proofs of the coefficient lemma (2.5.80), of six copies (2.5.85) and of 2.5.44.
- The definitions of the CM lattice, the theta function, `y`, the ring of integral series and the normal form, beyond the words above.
