## What this proof uses
- Standing assumptions: a CM field `E` with Weil data; `U(n)` the unitary group of the standard definite space `V` of rank `n`, `[U(n)]` its adelic quotient by `U(n)(E)`; a splitting `o : n₁ ⊕ n₂ ≃ n` of the basis, `diag(h₁, h₂)` the block element, and `o₁` the frame of the first `n₁` basis vectors. {lean New.SiegelWeil.integral_blockEmb_eq_zero_of_descentsVanish} {lean New.G.blockEmb} {lean New.SiegelWeil.firstFrame}
- The function: `T` is a set of finite places and `Y` a continuous function on `U(n)(𝔸)`, left invariant under `U(n)(E)` and right invariant under the integral finite points whose component is `1` at every place outside `T` and its conjugates. {lean New.HasLevel} {lean New.stdLevel} {lean New.Gf.supportedOn}
- Descents vanish: for every datum `f` on `Hom(ℍ^{n₁}, V)` fixed by the projection to the vacuum at the places of `T` and their conjugates, `g ↦ ∫ θ_f(g, h) Y(h) dh` over `[U(n)]` is `0` on `U(ℍ^{n₁})(𝔸)`. Here `ℍ^{n₁}` is the hyperbolic space of rank `2 n₁` and the kernel is twisted by `υ(det h)^{n₁}`, `υ` the splitting character. {lean New.SiegelWeil.DescentsVanish} {lean New.hyperbolicSpace} {lean New.WeilData.upsilonU1}
- Frames and the period: `ξ(h) = h⁻¹ o₁` is the frame of `h`, and `I(h) = ∫ Y(diag(h₁, h₂) h) dh₂` over `[U(n₂)]` the period, for a fixed `h₁`. {lean New.SiegelWeil.movedFrame} {lean New.SiegelWeil.blockPeriod}
- Characters and weight: `ψ_u(ξ) = ψ(δ ∑ u_{ij} ξ_{ij})`, without the terms at `T` and its conjugates, for `ψ` the standard additive character and `δ` an idele generating the inverse different; the weight of `ξ` is `|vac(α₀ ξ)|²`, `vac` the vacuum function and `α₀` a fixed idele. {lean New.SiegelWeil.frameChar} {lean New.SiegelWeil.frameWeight}
- The period is continuous in `h`. {lean New.SiegelWeil.continuous_blockPeriod}
- The period depends only on the frame: if `ξ(h) = ξ(h′)`, then `I(h) = I(h′)`. {lean New.SiegelWeil.blockPeriod_eq_of_movedFrame_eq}
- The second block: `diag(1, v)` commutes with `diag(h₁, 1)⁻¹`, does not change the frame `h⁻¹ o₁` when it multiplies `h` on the left, and embeds `U(n₂)(𝔸)` in `U(n)(𝔸)` as a closed subgroup. {lean New.SiegelWeil.inv_blockEmb_mul_secondBlock_mul} {lean New.SiegelWeil.movedFrame_secondBlock_mul} {lean New.SiegelWeil.isClosedEmbedding_secondBlock}
- The weight is not `0` exactly when every entry of the frame has integral finite part. {lean New.SiegelWeil.frameWeight_ne_zero_iff}
- Integrating first over `[U(n₂)]`: if the descents vanish, then for every `u`, `ψ_u(ξ(g))` times the weight of `ξ(g)` times `I(g)` is integrable over `U(n₂)(𝔸) \ U(n)(𝔸)` with integral `0`, with `ξ` and `I` taken at `g₀⁻¹ g`. {lean New.SiegelWeil.DescentsVanish.integral_frameChar_mul_blockPeriod_eq_zero}
- The conjugate period: for `Y` with that right invariance, some continuous `χ` of the values `u ↦ ψ_u(ξ(h))` equals the conjugate of `I(h)` at every `h` whose frame has nonzero weight. {lean New.SiegelWeil.exists_continuousMap_eq_conj_blockPeriod}
- Stone–Weierstrass: for a continuous family of frames `ξ(g)` and a function `w`, if `ψ_u(ξ(g)) w(g)` is integrable with integral `0` for every `u`, so is `χ(u ↦ ψ_u(ξ(g))) w(g)` for every continuous `χ`. {lean New.SiegelWeil.integral_continuousMap_frameChar_eq_zero}
- Positivity: a continuous `ρ ≥ 0` on a group, left invariant under a closed unimodular subgroup and integrable on the quotient with integral `0`, is `0`. {lean New.eq_zero_of_integral_cosetMeasure_eq_zero}

## Proof
1. Set `g₀ = diag(h₁, 1)`, `ξ(g) = (g₀⁻¹ g)⁻¹ o₁` and `I(g)` the period at `g₀⁻¹ g`, which is continuous in `g`. {lean lines 934-938}
2. Take `χ` with `χ(u ↦ ψ_u(ξ(g))) = conj I(g)` wherever the weight of `ξ(g)` is not `0`, by the conjugate period at `h = g₀⁻¹ g`. {lean lines 939-942}
3. For every `u`, `ψ_u(ξ(g))` times the weight times `I(g)` has integral `0` over `U(n₂)(𝔸) \ U(n)(𝔸)`, by integrating first over `[U(n₂)]`. {lean lines 943-946}
4. By Stone–Weierstrass, `F(g) = χ(u ↦ ψ_u(ξ(g)))` times the weight times `I(g)` is integrable there with integral `0`. {lean lines 947-951}
5. `F = ρ` with `ρ(g)` the weight of `ξ(g)` times `|I(g)|²`: where the weight is `0` both vanish, and elsewhere `χ` gives `conj I(g)`. {lean lines 952-959}
6. `ρ` is left invariant under the second block, since the frame is and the period depends only on the frame. {lean lines 960-964}
7. So `ρ ≥ 0` is integrable with integral `0`, and continuous as the frame, its weight and the period are; positivity gives `ρ = 0`. {lean lines 965-970}
8. At `g₀` the frame is `o₁`, which is integral, so its weight is not `0` and `I(g₀) = 0`, the period at `1`; this is the claim. {lean lines 971-977}

## About this proof
This turns vanishing descents into vanishing periods over the second block. A descent, integrated first over `[U(n₂)]`, pairs the period `I` against `ψ_u` of the frame, weighted by the vacuum's slice. So the weighted period is orthogonal to every character of the frame, and by Stone–Weierstrass to every continuous function of them. Where the weight is nonzero, `conj I` is such a function, so the weight times `|I|²` has integral `0`; being `≥ 0` and invariant under the second block, it vanishes. At `g₀` the frame `o₁` is integral and the weight is nonzero. Its user 6.3.115 applies this to the conjugate matrix coefficient of a form.

## Not opened
- The proofs of the lemmas listed under Uses.
- The definitions of the theta kernel, the Weil data and its splitting character, the vacuum function, the idele `α₀` and the quotient measures, beyond the words above.
