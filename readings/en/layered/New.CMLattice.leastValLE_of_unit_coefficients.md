## What this proof uses
- Standing assumptions: a CM lattice `C` for a prime `d ≡ 7 mod 8`; a prime `p` with `ℂ_p` and its valuation `v`; finite sets `J` and `X`; linear forms `μ_j` in variables `z_u`, `u ∈ X`, with coefficients in `ℂ_p`, and multiplicities `m_j`, for `j ∈ J`; and `Θ = ∏_j θ(μ_j z)^(m_j)`, the theta product (2.3.70). {lean New.CMLattice.leastValLE_of_unit_coefficients} {lean New.CMLattice.thetaProd}
- The least valuation (2.5.38): `val_n(ν) ≤ r` means that some coefficient of some product `∏_c (H_c Θ)(z_c)` over `n` copies `z_c` of the variables, of degrees `α_c` with `Σ_c α_c = ν`, has valuation at most `r`, the `H_c` integral series in the `y(μ_j z)`. {lean New.CMLattice.LeastValLE} {lean New.CMLattice.multiSeriesRing}
- The rate `γ_p = 1/(p − 1) − ρ_p`: it is `0`, `p/(p² − 1)` or `1/(2p − 2)` when `p` is split, inert or ramified in `ℚ(√−d)`. {lean New.gammaPrime}
- Katz's limit (2.5.20): for every `n` there is a series `g` in `y` over the integers of `ℂ_p` whose `n`-th coefficient `g_n` has `v(n! g_n) ≤ n γ_p`. {lean New.CMLattice.katz_divisibility_limit}
- A series in `y` at a form: such a `g`, taken at `μ_j z`, is an integral series in the `y(μ_j z)`. {lean New.CMLattice.subst_mem_multiSeriesRing}
- Six scaled copies (2.5.53): there are `p`-adic integers `δ_0 = 1, δ_1, …, δ_5` such that `∏_c Θ(δ_c z)` has an inverse `V` among the integral series in the `y(μ_j z)`. {lean New.CMLattice.exists_scaledThetaProd_mem_mul_eq_one} {lean New.CMLattice.scaledThetaProd}
- Rescaling (2.5.45): for integral series `H_c` in the `y(μ_j z)` and integers `δ_c` of `ℂ_p`, `c < n`, if the coefficient of `z^ν` in `∏_c (H_c Θ)(δ_c z)` has valuation at most `r`, then `val_n(ν) ≤ r`. {lean New.CMLattice.leastValLE_of_rescale}
- A coefficient at a linear form (2.3.77): the coefficient of `z^ν` in `g(Σ_u c_u z_u)` is `c^ν |ν|! g_|ν| / ν!`, where `c^ν = ∏_u c_u^(ν_u)`, `ν! = ∏_u ν_u!` and `|ν| = Σ_u ν_u`. {lean New.coeff_subst_linearSeries} {lean New.linearSeries}
- Whole numbers in `ℂ_p`: a nonzero whole number `k` has norm `p^(−v(k))`, `v(k)` the exponent of `p` in `k`. {lean New.norm_natCast_eq_inv_pow_padicValNat}
- The conclusion (2.5.54): if every coefficient of one form `μ_(i₀)` has norm `1`, then `val₆(ν) ≤ γ_p |ν| − v(ν!)` for every degree `ν`. {lean New.CMLattice.leastValLE_of_unit_coefficients}

## Proof
1. Katz's limit at `n = |ν|` gives a series `g` with `v(|ν|! g_|ν|) ≤ γ_p |ν|`. {lean lines 513-514}
2. Take `δ_c` and `V` from the six scaled copies, and let `G = g(μ_(i₀) z)`. {lean lines 515-517}
3. Let `H_0 = G V` and `H_c = 1` for `c ≠ 0`, integral series in the `y(μ_j z)`; as `δ_0 = 1`, `∏_c (H_c Θ)(δ_c z) = G V ∏_c Θ(δ_c z) = G`. By rescaling it is enough that the coefficient of `z^ν` in `G` has valuation at most `γ_p |ν| − v(ν!)`. {lean lines 518-530}
4. That coefficient is `μ_(i₀)^ν |ν|! g_|ν| / ν!`, and `μ_(i₀)^ν` has norm `1`. So its valuation is `v(|ν|! g_|ν|) − v(ν!) ≤ γ_p |ν| − v(ν!)`. {lean lines 531-541}

## About this proof
Katz's limit says that no divisibility of derivatives better than the rate `γ_p` holds for every series; this lemma carries that limit to products over six copies, once one form has unit coefficients. All the work sits in one copy: dividing Katz's series, taken at the unit form, by the unit `∏_c Θ(δ_c z)` makes the six-copy product that series itself, and a unit coefficient keeps the valuation. Its users are 2.5.158 and 2.5.162.

## Not opened
- The proofs of Katz's limit (2.5.20), of the six scaled copies (2.5.53) and of rescaling (2.5.45).
- The definitions of the CM lattice, the theta function, `y` and the integral series, beyond the words above.
