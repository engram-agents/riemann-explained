## What this proof uses
- Standing assumptions: a shape `𝔰` with `n = ϱ + 1` frame vectors, `r` the size of the matrices of `G₁` and `X₀` its positive part, of rank `k`; a Bessel system `X` with size parameter `B` and decay parameter `f`, full Bessel function `W` with values in a space with basis `I`, and degree `deg`. {lean New.BesselSystem.isL2Contraction_gramSection} {lean New.Shape.G₁}
- The hypotheses: `8r ≤ P`, `B⁵ ≤ P`, `0 < c`; every `Y` within `P⁻⁶` of the frame matrix `Z` has `c ≤ gramDiscReal Y` and is bounded in the cell for `P`; `A` is compact, of operator norm at most `P²⁰`, and contains `Ω ⊆ 𝖴⁰`; `s` and every `τ(ω)` lie in the Bessel subgroup, `τ` a map from the fixer factors `ω` (below) to `G₁`. {lean New.RealPlace.gramDiscReal} {lean New.RealPlace.IsBoundedInCell}
- The constants: `μ` is the fixer measure for `c`, and `K = P^{2000 n²} |I| / deg`.
- Fixer factors (4.3.225, 4.3.173, 4.3.174): the pairs `ω = (h, v)` with `h ∈ U(X₀)` and `v` in the frame-fixing unipotent subgroup `𝖴⁰`; the fixer measure for `c` is `openCellConst · c^{k−1}` times Haar measure; the fixer ball of radius `R` is the pairs with `‖v‖ ≤ R`. {lean New.Shape.FixerFactors} {lean New.Shape.fixerMeasure} {lean New.Shape.fixerBall} {lean New.Shape.mem_fixerBall}
- The Gram section (4.3.118): `γ_Z` is the element of `G₁` with matrix `sectionMatrix Z Zᴴ` when `Z` is in the open cell, and `1` otherwise; `h` acts in `G₁` through `embedH`. {lean New.RealPlace.gramSection} {lean New.RealPlace.embedH}
- Contractions: for a measure `m` on the parameters and measures `ν`, `λ` on the points, a finite family of kernels `k_i`, integrated against `ν`, is an `L²` contraction from `λ` to `m` when `∫ Σ_i |∫ φ(y) k_i(ω, y) dν(y)|² dm(ω) ≤ ∫ |φ|² dλ` for every bounded measurable `φ`. {lean New.IsL2Contraction}
- The conclusion (4.3.226): with `m` the measure `μ` conditioned on `U(X₀) × Ω`, the kernels `W_i(s γ_Z (v h)⁻¹ y) · conj W_j(τ(ω) y)`, integrated on `A`, are an `L²` contraction from `(μ(U(X₀) × Ω))⁻¹ K` times the measure of density `1_A ‖W‖²` to `m`. {lean New.BesselSystem.isL2Contraction_gramSection}
- Schur bounds (a field of the system): for `P ≥ B⁵`, `W` has continuous right derivatives `V_w`, `w` a word, all Bessel functions, with `∫_{𝖴∖G₁} |∫ φ(y) V_w(g y) dy|² dg ≤ P^{2|w|} D ∫ |φ|²` for integrable `φ` and `|w| ≤ 2n²`, where `D = |I| / deg` and `𝖴` is the unipotent subgroup. {lean New.RealPlace.HasSchurBound} {lean New.SchurLe}
- Bessel functions: the full and the cut function of a cut pair are continuous Bessel functions. {lean New.IsCutPair} {lean New.IsBesselFunction}
- The integral at the Gram section (4.3.192), hypotheses: `8r ≤ P`; `F` has the Schur bound with `P` and `D`; `0 < c`, and every `Y` within `P⁻⁶` of `Z` has `c ≤ gramDiscReal Y` and is bounded in the cell; `ψ` is measurable, integrable and `0` where the operator norm exceeds `P²⁰`. {lean New.RealPlace.lintegral_gramSection_integral_le}
- Its conclusion: the integral over the fixer ball of radius `P²⁰`, for the fixer measure, of `|∫ ψ(y) F(γ_Z (v h)⁻¹ y) dy|²` is at most `P^{2000 n²} D ∫ |ψ|²`.
- Columns (4.3.224): for `W` a continuous Bessel function, `A` compact, `g` measurable, `s` and all `τ(ω)` in the Bessel subgroup: if `∫_S |∫ ψ(y) W(g(ω) y) dy|² dμ ≤ K ∫ |ψ|²` for all measurable integrable `ψ` vanishing off `A`, the kernels `W_i(s g(ω) y) conj W_j(τ(ω) y)` on `A` are an `L²` contraction from `(μ S)⁻¹ K` times density `1_A ‖W‖²` to `μ` given `S`. {lean New.isL2Contraction_of_columns}

## Proof
1. Let `g₀(h, v) = γ_Z (v h)⁻¹`. {lean lines 457-457}
2. Since `Ω ⊆ A` and every point of `A` has operator norm at most `P²⁰`, `U(X₀) × Ω` lies in the fixer ball of radius `P²⁰`. {lean lines 458-459}
3. For measurable integrable `ψ` vanishing off `A`, bound the integral over `U(X₀) × Ω` by the one over that ball; the integral at the Gram section (4.3.192), with the Schur bound of `X` at `P`, gives `∫_{U(X₀)×Ω} |∫ ψ(y) W(g₀(ω) y) dy|² dμ ≤ K ∫ |ψ|²`. {lean lines 460-467}
4. Columns (4.3.224), with `W` a continuous Bessel function, `A` compact and `g₀` measurable, turns this into the contraction. {lean lines 468-469}

## About this proof
This is Schur's bound in operator form at the Gram section `γ_Z`. Weighted by `μ` conditioned on the fixer factors `(h, v)` with `v ∈ Ω`, the kernel pairing `W` at `s γ_Z (v h)⁻¹ y` with `W` at `τ(ω) y` is an `L²` contraction from `(μ(U(X₀) × Ω))⁻¹ K` times the measure of density `1_A ‖W‖²` to `μ` conditioned on `U(X₀) × Ω`. The analytic work is in 4.3.192, which bounds one column `∫ ψ(y) W(γ_Z (v h)⁻¹ y) dy` over the fixer ball through the Schur bounds of the derivatives of `W`. This proof bounds the integral over `U(X₀) × Ω` by the one over the ball, and 4.3.224 passes from single columns to the matrix of kernels. Its user is 4.3.233 (`exists_isKernelBound_gramSection`).

## Not opened
- The proofs of 4.3.192 and 4.3.224.
- The definitions of Bessel systems and cut pairs, the Gram section, the open cell, the Gram discriminant, boundedness in the cell, the constant `openCellConst` and the Bessel subgroup, beyond the words above.
