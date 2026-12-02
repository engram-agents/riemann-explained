## What this proof uses
- Standing assumptions: a shape with group `G₁`, the unitary group of the hermitian form made of `ϱ` hyperbolic planes, the standard positive form on an index set `X₀` and one vector `z` of norm `−1`; the frame `e₁, …, e_ϱ, z`; `k = |X₀|` and `r = k + 2ϱ + 1`. {lean New.RealPlace.lintegral_gramSection_le} {lean New.Shape.G₁} {lean New.Shape.k} {lean New.Shape.r}
- The fixer measure `ds = fixerHaar`: the image of `du dh` under `(u, h) ↦ u ε(h)`, with `du` the measure on `𝖴⁰`, the unipotent group fixing the frame, pushed from Lebesgue measure on its parameters, `dh` the Haar measure of mass one on `U(X₀)`, and `ε(h)` acting by `h` on `X₀` and fixing the other basis vectors. {lean New.RealPlace.fixerHaar}
- The cell: `Ω` is the open cell of the invertible `Z` whose inverse has last diagonal entry of absolute value less than `1`; `𝗀(Z) = |det Z|² − |det Z₀|²`, `Z₀` the upper left `ϱ × ϱ` block; for `Z ∈ Ω`, `γ_Z = gramSection Z` has `Z` as its matrix of products of the frame with its image. {lean New.Shape.openCell} {lean New.RealPlace.gramDiscReal} {lean New.RealPlace.gramSection} {lean New.Shape.FrameMatrix}
- Volumes: `σ(j) = 2π^j/(j − 1)!` is the area of the unit sphere in `ℂ^j`, and `vol U(j) = σ(1) σ(2) ⋯ σ(j)`, which is positive. {lean New.sphereDensity} {lean New.volU} {lean New.volU_pos}
- The constant: `c = vol U(k) / vol U(r) · σ(k)`. {lean New.Shape.openCellConst}
- The conclusion: for measurable `f` on `G₁` with values in `[0, ∞]`, the integral over `Z ∈ Ω`, with density `c 𝗀(Z)^(k − 1)`, of `∫∫ f(s′ γ_Z s)` over `s, s′` for `ds` is at most the integral of `f` over `G₁` for Haar measure, normalised through the compact dual. {lean New.RealPlace.lintegral_gramSection_le}
- The measure on sections (4.3.159): `m = gramSectionMeasure` is the image of `σ(k)/2^(ϱ+1) · 𝗀(Z)^(k − 1) dZ ds′`, `dZ` Lebesgue measure, over `Z ∈ Ω` and `s′` for `ds`, under `(Z, s′) ↦ s′ γ_Z`. {lean New.RealPlace.gramSectionMeasure}
- Its law (4.3.165): the image of `m` under `g ↦ g e`, `e` the frame, is at most the fibre measure of the Gram map over the Gram matrix of `e`. {lean New.RealPlace.leGramFibre_gramSectionMeasure}
- The fibre measure on frames: an s-finite measure on `G₁` with that property, convolved with `ds`, is at most `λ` times this Haar measure, `λ = vol U(r) / (vol U(k) 2^(ϱ+1))`. {lean New.LeGramFibre.mconv_fixerHaar_le}
- Convolution: for s-finite measures, the integral of a measurable `f` for `m ∗ ds` is `∫∫ f(g s)` over `s` for `ds` and `g` for `m`.

## Proof
1. `λ = vol U(r) / (vol U(k) 2^(ϱ+1))` is positive, as the volumes are. {lean lines 593-598}
2. The volumes cancel: `λ c = σ(k)/2^(ϱ+1)`, so `λ` times the density of the statement is the density of `m`. {lean lines 599-602}
3. As `0 < λ < ∞`, it suffices to prove the inequality multiplied by `λ`. By step 2, `λ` times the left side is the integral over `Z ∈ Ω` of `σ(k)/2^(ϱ+1) · 𝗀(Z)^(k − 1) ∫∫ f(s′ γ_Z s)`. {lean lines 603-609}
4. By the definition of `m`, this is `∫∫ f(g s)` over `s` for `ds` and `g` for `m`, and by convolution it is the integral of `f` for `m ∗ ds`. {lean lines 610-615}
5. By 4.3.165 and the fibre measure on frames, `m ∗ ds` is at most `λ` times Haar measure, so this is at most `λ ∫ f`. {lean lines 616-617}

## About this proof
This turns a bound for measures into the mean value inequality; the step adds nothing beyond the `λ` of the frame lemma. The work is elsewhere: 4.3.165 bounds the law of `s′ γ_Z e` by the fibre measure of the Gram map, and the lemma on frames bounds any such measure, convolved with `ds`, by `λ` times Haar measure. The constant `c` is chosen so that `λ c` is the constant `σ(k)/2^(ϱ+1)` in the density of `m`; multiplying by `λ` therefore turns the left side into the integral of `f` for `m ∗ ds`, and `λ` cancels. A check of the constants at `ϱ = 0`, `k = 1`, so `r = 2`: `σ(1) = 2π` and `σ(2) = 2π²`, so `vol U(1) = 2π` and `vol U(2) = 4π³`; then `c = (2π/4π³) · 2π = 1/π` and `λ = 4π³/(2π · 2) = π²`, and `λ c = π = σ(1)/2`. With `k = 1` the power `𝗀(Z)^0` is `1`, so the density is the constant `1/π`. Its user is 4.3.179 (`lintegral_lintegral_gramSection_le`), which applies it with `f` a cutoff times a function left invariant under the Bessel subgroup.

## Not opened
- The proofs of 4.3.165, of the fibre measure on frames and of the convolution formula.
- The definitions of the shape, the open cell, `γ_Z`, the fixer measure and the fibre measure of the Gram map, beyond the words above.
