## What this proof uses
- Standing assumptions: a CM lattice `C` for a prime `d ≡ 7 mod 8`; a prime `p` with `ℂ_p` and its valuation `v`; finite sets `J` and `Φ`, and a subset `Φ₀` of `Φ`; linear forms `μ_i` and multiplicities `m_i` for `i ∈ J`; and `Θ = ∏_i θ(μ_i z)^(m_i)`, the theta product. {lean New.CMLattice.leastValLE_six_of_isCouplingFamily} {lean New.CMLattice.thetaProd}
- The hypotheses: `p > 2` is inert in `K = ℚ(√−d)`, that is `χ_K(p) = −1`; each `μ_i` is integral; `‖ϖ‖ = p^(−ρ_p)`; and `Θ` has the normal form at `ϖ` for the exponents `I_p°`, here the odd numbers, with `l_(s,0)` a unit for odd `s`. {lean New.chiK} {lean New.partnerExponents}
- The normal form (2.1.27): `Θ(ϖ z) = W exp(ϖ^(p+1)/p Σ_s Σ_b l_(s,b) Γ_s^(p^b))` with `W` integral, `s` odd, and `Γ_s` the sum of all `z_τ^(p^s) z_(pr_s τ)`, where `pr_s τ` is the partner of the place `τ` for the exponent `s`. {lean New.HasNormalForm}
- A coupling family: odd exponents `e_τ` for `τ ∈ Φ₀`, with partners `τ⁺ = pr_(e_τ) τ`, such that for each `τ ∈ Φ₀`, `pr_s τ₁ = τ⁺` with `τ₁ ∈ Φ₀` and `s ≤ e_τ` odd forces `τ₁ = τ` and `s = e_τ`. Each coupling `z_τ^(p^(e_τ)) z_(τ⁺)` is then of strictly lowest degree among those with partner `τ⁺`. {lean New.IsCouplingFamily}
- The degrees (2.5.58, 2.5.59, 2.5.63, 2.5.64): for whole numbers `j_τ`, `ν′` is the degree of `∏_(τ∈Φ₀) z_τ^(p^(e_τ) j_τ)` and `ν″` that of `∏_(τ∈Φ₀) z_(τ⁺)^(j_τ)`, so `|ν′| = Σ_(τ∈Φ₀) p^(e_τ) j_τ` and `|ν″| = |j| = Σ_(τ∈Φ₀) j_τ`; `ν = ν′ + ν″`. {lean New.powerDegree} {lean New.partnerDegree} {lean New.degree_powerDegree} {lean New.degree_partnerDegree}
- The least valuation (2.5.38): `val₆(ν) ≤ r` means that some coefficient of some product `∏_c (H_c Θ)(z_c)` over six copies `z_c` of the variables, of degrees `α_c` with `Σ_c α_c = ν`, has valuation at most `r`, the `H_c` integral series in the `y(μ_i z)`. {lean New.CMLattice.LeastValLE} {lean New.CMLattice.multiSeriesRing}
- The numbers (2.5.81): at inert `p`, `ρ_p = 1/(p² − 1) ≥ 0` and `γ_p = 1/(p − 1) − ρ_p = p/(p² − 1)`, and `ρ_p (p + 1) = 1/(p − 1)`. {lean New.varpiValuation} {lean New.gammaPrime} {lean New.CMLattice.varpiValuation_mul_add_one_of_inert} {lean New.varpiValuation_nonneg}
- The partner bound (2.5.86): under the same hypotheses, `v(ν″!) + val₆(ν) ≤ |j|/(p − 1) − |j| − ρ_p |ν|`, where `ν″! = ∏_u (ν″_u)!` over the coordinates `u`, and likewise `ν′!`. {lean New.CMLattice.leastValLE_partnerDegree_of_isCouplingFamily}
- Legendre: for `p` prime and `n < p^k` for some `k`, `v(n!) ≤ n/(p − 1)`. {lean New.padicValNat_factorial_mem_Icc}
- A larger bound (2.5.41): if `val₆(ν) ≤ r` and `r ≤ r′`, then `val₆(ν) ≤ r′`. {lean New.CMLattice.LeastValLE.mono}
- The conclusion (2.5.87): `val₆(ν) ≤ −|j|`, and `v(ν′!) + v(ν″!) + val₆(ν) ≤ γ_p |ν| − |j|`. {lean New.CMLattice.leastValLE_six_of_isCouplingFamily}

## Proof
1. By the partner bound, `val₆(ν) ≤ |j|/(p − 1) − |j| − ρ_p |ν| − v(ν″!)`, and `|ν| = |ν′| + |j|` by the degrees. {lean lines 594-602}
2. First bound: each `e_τ` is odd, so `p^(e_τ) ≥ p` and `|ν′| ≥ p |j|`, hence `|ν| ≥ (p + 1) |j|` and, as `ρ_p (p + 1) = 1/(p − 1)`, `|j|/(p − 1) ≤ ρ_p |ν|`; with `v(ν″!) ≥ 0` the bound of step 1 is at most `−|j|`. {lean lines 603-613}
3. Second bound: by Legendre at each coordinate, summed, `v(ν′!) ≤ |ν′|/(p − 1)`, and `γ_p |ν| = (|ν′| + |j|)/(p − 1) − ρ_p |ν|`, so the bound of step 1 is at most `γ_p |ν| − |j| − v(ν′!) − v(ν″!)`. {lean lines 614-619}

## About this proof
The partner bound (2.5.86) still carries the terms `|j|/(p − 1)` and `−ρ_p |ν|`; this lemma puts it in the two forms its users need. Because every exponent of the family is odd, the power half `ν′` of the degree is, in total degree, at least `p` times the partner half, and at an inert prime that makes `ρ_p |ν|` at least `|j|/(p − 1)`, which gives the bound `−|j|`. Legendre's formula then trades the remaining `|ν′|/(p − 1)` for the factorial `v(ν′!)`, which gives the bound by `γ_p |ν|`. Its users are 2.5.159 and 2.5.161.

## Not opened
- The proofs of the partner bound (2.5.86) and of `ρ_p (p + 1) = 1/(p − 1)` (2.5.81).
- The definitions of the CM lattice, the theta function, `y`, the ring of integral series and the normal form, beyond the words above.
