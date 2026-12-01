## What this proof uses
- Standing assumptions: base data `D`, with forms on a space of rank `n` and `c` the common multiple of its stabiliser orders; auxiliary places `Q_j`, `j ∈ J`, with `ℓ^ν ∣ q_j − 1`; the Hecke algebra `𝕋` of level `Q`; `ρ_z` the twist of the Galois representation of a system `z` by a character `χ`. {lean New.Patching.BaseLevel.smul_top_coeff_mem_ellIntegralForms} {lean New.Patching.BaseLevel.heckeAlgebra}
- The data: polynomials `e_j` over the integers of `ℚ̄_ℓ`; `u ≠ 0`; `A`, `δ₀ ∈ 𝕋`; an integer `n₀` of `ℚ̄_ℓ`. {lean New.Patching.BaseLevel.smul_top_coeff_mem_ellIntegralForms}
- The hypotheses on the places: every `Q_j` is off the base level; `χ` is `1` at the tame generators `γ_j`; at each `Q_j`, every system of base level where `A δ₀` does not vanish has a Hecke polynomial at `Q_j` with a root chain for `e_j`, `q_j`, `1/χ(φ_j)` and `u`, `φ_j` the Frobenius element. {lean New.Patching.BaseLevel.IsOffLevel} {lean New.Patching.HasRootChain}
- The hypotheses on `𝒟` and the forms: `2 n! (n₀ c²)^{#J+1}` divides `ℓ^ν` in the `ℓ`-adic integers; `𝒟 ∈ 𝕋[α]` has `(δ₀ − n₀) 𝒟` in the tied ideal; `l` is a form of base level and `h l` is integral for a natural `h`; the form `y` of level `Q` has `A δ₀ l = n₀ A y`, `δ₀ y = n₀ y`, and `𝒟_S y = 0` for every `S ≠ J`. {lean New.Patching.BaseLevel.tiedIdeal} {lean New.Patching.BaseLevel.ellIntegralForms}
- The conclusion (7.3.328): `h c A^{#J+1} 𝒟_J y` is integral, where `𝒟_S` is the coefficient of `∏_{j ∈ S} α_j` in `𝒟`. {lean New.Patching.BaseLevel.smul_top_coeff_mem_ellIntegralForms}
- The tied ideal: the ideal of `𝕋[α]`, the polynomials over `𝕋` in the `α_j`, spanned by `ℓ^ν tr[g]` and `tr[(γ_j − 1 − α_j (φ_j − 1) e_j(φ_j)) g]` for Galois elements `g`, with `tr[g]` the function `z ↦ tr ρ_z(g)`. {lean New.Patching.BaseLevel.tiedIdeal}
- Reduction modulo (7.3.120, 7.3.318): integral operators have no `2 n!`-torsion, so for `ℓ^ν = 2 n! · m` there is a ring map `σ` on them that kills every `T` with `2 n! T ∈ ℓ^ν ·` (integral operators) and with `σ T = σ T′` only if `T − T′ ∈ m ·` (integral operators). {lean New.Patching.exists_isReductionMod} {lean New.Patching.IsReductionMod} {lean New.Patching.BaseLevel.isSMulRegular_integralEnd}
- The deformed norm family (7.3.322): under the hypotheses on the places, with `δ = c² A δ₀`, there are integral operators `𝒩_S`, `S ⊆ J`, commuting with `𝕋`, with `𝒩_∅ = Nm`, the sum over `∏_j GL_n(𝔽_{Q_j})`, and integral `Y_S` with `Y_∅ = δ^{#J}`, as on the next line. {lean New.Patching.BaseLevel.exists_deformed_norm_family} {lean New.Patching.BaseLevel.residueRep}
- Its congruences: under `σ`, `Σ_S 𝒩_{Sᶜ} P_S` vanishes for every `P` in the tied ideal, `P_S` its coefficients, and `δ^{#J} 𝒩_S` equals `Y_S Nm`. {lean New.Patching.BaseLevel.exists_deformed_norm_family}
- A divisibility (7.3.324): `δ₀ − n₀` divides `(c² A δ₀)^k − (n₀ c²)^k A^k` in `𝕋`, for every `k`. {lean New.Patching.BaseLevel.sub_dvd_pow_sub_smul_pow}
- Norms (7.3.323): with every `Q_j` off the base level, some integral operator `Ψ` has `Nm(Ψ z) = c z` for every form `z` of base level. {lean New.Patching.BaseLevel.exists_norm_apply_eq_smul}
- The top term (7.3.327): for a natural `i`, with `Y_∅ = δ^i`, if `Nm v = h c l`, `A δ₀ l = n₀ A y`, `δ₀ y = n₀ y` and `𝒟_S y = 0` for `S ≠ J`, then `Σ_S Y_{Sᶜ} Nm δ 𝒟_S` sends `v` to `(n₀ c²)^{i+1} h c A^{i+1} 𝒟_J y`. {lean New.Patching.BaseLevel.sum_mul_residueRep_apply_eq_smul}
- Products: integral operators act on forms by composition. {lean New.Patching.BaseLevel.integralEnd_mul_apply}

## Proof
1. Put `δ = c² A δ₀`, `n₁ = n₀ c²` and `i = #J`, write `ℓ^ν = 2 n! · n₁^{i+1} μ′`, and take `σ` from reduction modulo with `m = n₁^{i+1} μ′`. {lean lines 468-482}
2. Take the family `𝒩`, `Y` (7.3.322) and `G = Σ_S 𝒩_{Sᶜ} 𝒟_S`. By 7.3.324, `(δ^{i+1} − n₁^{i+1} A^{i+1}) 𝒟` is tied, and `𝒩` commutes with `𝕋`, so `σ(n₁^{i+1} A^{i+1} G) = σ(δ^{i+1} G) = σ(G′)`, `G′ = Σ_S Y_{Sᶜ} Nm δ 𝒟_S`. {lean lines 483-510}
3. So `n₁^{i+1} A^{i+1} G − G′ = n₁^{i+1} μ′ W` for an integral `W`. Take `Ψ` from norms (7.3.323) and `v = Ψ(h l)`: then `Nm v = h c l`, and `v` is integral as `h l` is. {lean lines 511-518}
4. By the top term (7.3.327), `G′ v = n₁^{i+1} h c A^{i+1} 𝒟_J y`. Cancelling `n₁^{i+1}`, nonzero as it divides `ℓ^ν`, `h c A^{i+1} 𝒟_J y = (A^{i+1} G − μ′ W) v`, integral. {lean lines 519-532}

## About this proof
This shows that the top coefficient `𝒟_J` of a polynomial `𝒟` tied to `δ₀ − n₀` clears denominators: `h c A^{#J+1} 𝒟_J y` is integral. The proof works modulo `ℓ^ν / (2 n!)` with the deformed norm family of 7.3.322, which kills the tied ideal; as `(δ^{#J+1} − (n₀ c² A)^{#J+1}) 𝒟` lies in it, `(n₀ c² A)^{#J+1}` times the family's combination `G` of the `𝒟_S` agrees with a sum `G′`, and on `v = Ψ(h l)` only the term `S = J` of `G′` survives, a multiple of `𝒟_J y`. The divisibility `2 n! (n₀ c²)^{#J+1} ∣ ℓ^ν` turns the congruence into an equality up to `(n₀ c²)^{#J+1} μ′` times an integral operator, and dividing by `(n₀ c²)^{#J+1}` gives the claim. Its user turns a common Ribet element into the diagonal operator with integral values (7.3.331).

## Not opened
- The proofs of 7.3.120, 7.3.322, 7.3.323, 7.3.324 and 7.3.327.
- The definitions of the base data, the levels, the Hecke algebra and its action, integral operators and forms, the residue representation `Nm` and the root chain, beyond the words above.
