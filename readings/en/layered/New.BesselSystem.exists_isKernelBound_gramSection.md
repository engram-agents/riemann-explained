## What this proof uses
- Standing assumptions: a shape `𝔰` with `n = ϱ + 1` frame vectors, `G₁` of rank `r` and a positive space of rank `k`; a Bessel system `X` with size parameter `b`, its Bessel function `W` with values in `ℂ^I`, and degree `deg`; a frame Gram matrix `Z` with Gram discriminant `𝗀(Z)` (4.3.63) and its section `γ_Z` (4.3.118). {lean New.BesselSystem} {lean New.RealPlace.gramDiscReal} {lean New.RealPlace.gramSection}
- The hypotheses: `b ≤ ρ`, `ρ⁻¹ ≤ 𝗀(Z)`, the entries of `Z` have norm at most `ρ²`; `s` and every `g(h, v)` lie in the Bessel subgroup, for the pairs `(h, v)` of the fixer factors (4.3.225). {lean New.BesselSystem.exists_isKernelBound_gramSection} {lean New.Shape.FixerFactors}
- The conclusion (4.3.233): some compact `C`, finite measure `ν` and probability measure `P` on the fixer factors form a kernel bound (4.3.232) for the kernel `W(s γ_Z (v h)⁻¹ z) ⊗ W(g(h, v) z)^*`, as on the next line. {lean New.BesselSystem.exists_isKernelBound_gramSection} {lean New.BesselSystem.IsKernelBound}
- Its bound: for bounded measurable `φ`, the mean over `P` of the squared norm of `∫_C φ(z)` times the kernel is at most `∫ |φ|² dν`; `ν` has mass at most `ρ^(10⁵ n⁴) |I|² / (deg · c · (𝗀(Z)/2)^(k−1))`, for almost every `(h, v)`, `C` contains every `z` of the box of radius `ρ` with Bessel length of `s γ_Z (v h)⁻¹ z` at most `ρ`. {lean New.BesselSystem.IsKernelBound} {lean New.Shape.openCellConst}
- The size parameter: a Bessel system has `b ≥ 8 r`; the open cell constant `c` is positive (4.3.56, 4.3.57). {lean New.BesselSystem} {lean New.Shape.openCellConst_pos}
- Tubes: for `T ≥ 8 r` there are a compact `C` of norm at most `T^10` and a measurable `Ω` in the frame-fixing unipotent group, of finite nonzero Haar measure, such that `C` contains `u w` for `u` in `Ω` and `w` of norm at most `T`, and meets each orbit of that group in measure at most three times that of `Ω`. {lean New.RealPlace.exists_tube} {lean New.RealPlace.IsTube} {lean New.RealPlace.IsTube.lintegral_indicator_le}
- The mass of `W` (4.3.223): if a measurable `C` has norm at most `R ≥ 1` and meets each orbit of the frame-fixing unipotent group in measure at most `K`, then `∫_C ‖W‖² ≤ K (2 R²)^(2n²) |I|`. {lean New.BesselSystem.lintegral_indicator_mul_enorm_sq_le}
- Sizes at and near `Z` (4.3.212, 4.3.213): if `n ≤ ρ`, `ρ⁻¹ ≤ 𝗀(Z)` and the entries have norm at most `ρ²`, then `Z` is in the open cell and every `T ≥ ρ^(8n)` bounds `‖Z⁻¹‖`, `‖Z‖` and `1/ν(Z)`; if also `8 n ≤ ρ`, every `Z′` within `(ρ₁^6)⁻¹` of `Z`, for `ρ₁ ≥ ρ^(9n)`, has `𝗀(Z)/2 ≤ 𝗀(Z′)` and these sizes at most `ρ₁`. {lean New.RealPlace.isBoundedInCell_of_inv_le_gramDiscReal} {lean New.RealPlace.gramDiscReal_div_two_le_and_isBoundedInCell}
- Schur's bound at the section (4.3.226): let the sizes near `Z` hold at `ρ₁` with `8 r ≤ ρ₁` and `b⁵ ≤ ρ₁`, let `C` be compact of norm at most `ρ₁^20` and contain `Ω`, and let `s` and the shifts lie in the Bessel subgroup; then the next line holds. {lean New.BesselSystem.isL2Contraction_gramSection}
- Its contraction: with `μ` the Haar measure on the fixer factors times `c′ = c (𝗀(Z)/2)^(k−1)` and `P` the measure `μ` conditioned on `v ∈ Ω`, the kernel is a contraction into `(μ(U(k) × Ω))⁻¹ K` times the measure `‖W‖²` on `C`. {lean New.BesselSystem.isL2Contraction_gramSection}
- The constant `K`: `ρ₁^(2000 n²) |I| / deg`. {lean New.BesselSystem.isL2Contraction_gramSection}
- The powers (4.3.227): for `ρ ≥ 1`, `ρ₀ = ρ^(9n)` and `ρ₁ = (ρ₀⁵)^n`, the product `ρ₁^(2000 n²) ρ₀⁵ (ρ ρ₁^40)^(2n²)` is at most `ρ^(10⁵ n⁴)`. {lean New.scale_mul_le_pow}
- Cancelling (4.3.228): in a bound `(c′ ω)⁻¹ (K′ |I| / deg) m` with `m ≤ p ω q |I|`, the finite nonzero `ω` cancels, leaving `K′ p q |I|² / (deg c′)`. {lean New.toReal_inv_mul_mul_le}
- Short length (4.3.229): if `8 n ≤ ρ`, `ρ^(9n) ≤ R`, `ρ⁻¹ ≤ 𝗀(Z)`, `‖Z⁻¹‖ ≤ R`, `s` in the Bessel subgroup, `v` in the frame-fixing unipotent group, `z` in the box of radius `ρ` and the Bessel length of `s γ_Z (v h)⁻¹ z` at most `ρ`, then `‖v⁻¹ z‖ ≤ R⁵`. {lean New.norm_inv_mul_le_of_besselLength_le}

## Proof
1. `8 r ≤ b ≤ ρ` and `r ≥ n`, so `8 n ≤ ρ` and `2 ≤ ρ`; and `𝗀(Z)/2 > 0`. {lean lines 620-627}
2. Put `ρ₀ = ρ^(9n)` and `ρ₁ = (ρ₀⁵)^n`; then `ρ ≤ ρ₀ ≤ ρ₀⁵ ≤ ρ₁`. {lean lines 628-634}
3. Take a tube `C` of size `ρ₀⁵` with base `Ω`, as `8 r ≤ ρ₀⁵`; its elements have norm at most `ρ₁^20`. {lean lines 635-638}
4. By the mass of `W`, with `R = ρ₁^20`, `K = 3 vol(Ω)`, `2 ≤ ρ` and `3 ≤ ρ₀⁵`, `∫_C ‖W‖² ≤ ρ₀⁵ vol(Ω) (ρ ρ₁^40)^(2n²) |I|`. {lean lines 639-644}
5. With `μ` the Haar measure on the fixer factors times `c′`, take `P` as `μ` conditioned on `v ∈ Ω`, a probability measure, and `ν` as `(μ(U(k) × Ω))⁻¹ K` times the measure `‖W‖²` on `C`. {lean lines 645-655}
6. The contraction is Schur's bound at the section, with `8 r ≤ ρ₁`, `b⁵ ≤ ρ₁`, the sizes near `Z` at `ρ₁`, and `Ω` inside `C`. {lean lines 656-664}
7. `ν` is finite, as `∫_C ‖W‖²` is. {lean lines 665-667}
8. In the mass of `ν` the volume of `Ω` cancels, and the powers give at most `ρ^(10⁵ n⁴) |I|² / (deg c′)`. {lean lines 668-674}
9. `Z` has `‖Z⁻¹‖ ≤ ρ₀`; so for `v` in `Ω` and `z` as in the bound, `‖v⁻¹ z‖ ≤ ρ₀⁵` by short length, and `z = v (v⁻¹ z)` lies in `C`. {lean lines 675-682}

## About this proof
This is the kernel bound at the section of a Gram matrix: averaged over random shifts in the fixer of the frame, the kernel `W(s γ_Z (v h)⁻¹ z) ⊗ W(g(h, v) z)^*` on a compact set is an `L²` contraction into a measure of mass at most `ρ^(10⁵ n⁴) |I|² / (deg c′)`. The set is a tube over a piece `Ω` of the frame-fixing unipotent group, and the shifts are drawn from Haar measure conditioned on `Ω`. Schur's bound (4.3.226) gives the contraction, the mass of `W` on the tube is at most three times `vol(Ω)` times a power of the size, and `vol(Ω)` cancels between the two. The tube is wide enough that every point of short Bessel length lies in it. Its user is the open cell bound (4.3.234).

## Not opened
- The proofs of the existence of tubes, of the mass of `W` (4.3.223), of Schur's bound at the section (4.3.226), of the sizes at and near `Z` (4.3.212, 4.3.213), of the powers (4.3.227), of cancelling (4.3.228) and of short length (4.3.229).
- The definitions of the frame, the section, the fixer factors, the Bessel subgroup, the Bessel length, the open cell constant and the Gram discriminant, beyond the words above.
