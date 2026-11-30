## What this proof uses
- Standing assumptions: a CM base field `E`; a model `X` over `R` (a Kuga–Sato tower) with base `Z` and covers `W_i` at the levels `i`; `ℓ`-adic cohomology `V^n(Z)`, `n ≤ 2 dim X`, with Hecke operators `T`; `ε : ℂ ≅ ℚ̄_ℓ` agreeing with the place `A` on `E`; a combination `c` of words `L` in the Hecke indices; `b` in the Hecke algebra.
- The hypotheses: the level is neat; `R` maps into the integers of `A`; for every degree `n`, every word `L` and every `b` in the span of `GUPlus`, at all large levels the coset sums of leg pull-backs over `b τ_L` and over `b` of pull-backs composed with `T_L` agree after any additive map.
- The hypothesis on `c`: `c(T)` kills every vector of `ℂ_ℓ ⊗ V^n(Z)`, for each `n`, of Hodge–Tate weight `h` for the decomposition group of `A`.
- The conclusion: `b c(τ)` is `h`-null, with `c(τ) = Σ_L ε⁻¹(c_L) τ_L` the same combination of Hecke elements. {lean New.Variety.IsNullHecke}
- The Lefschetz formula over marked pairs: at a neat level, if on all large levels `i` and for every `α` the combination of the maps `leg_{i,q} ≫ m_α`, with coefficient `b(q)`, is `h`-null in the geometric sense, then `b` is `h`-null. {lean New.Variety.Model.isNullHecke_of_isNullFamily}
- Half of the Atiyah–Bott formula: for `Y` proper with an atlas of dimension `d` over `E`, `W` projective with one over an algebraically closed `k ⊇ E` inside `ℚ̄_ℓ`, maps `u_i : W → Y` and `b_i ∈ k`, if `Σ b_i λ_h(u_i^* x) = 0` for every Hodge class `x` of `Y` over `E` of degree `q ≤ d` (or `h > d`), then `Σ b_i [u_i]` is `h`-null. {lean New.Variety.ellAdicCohom.woods_hole}
- Hodge–Tate vectors: for `Y` proper, charted and smooth of dimension `d`, `W` proper, `R` integral at `A`, and a Hodge class `x` of `Y` over `E` of degree `q`, there are `v` in `ℂ_ℓ ⊗ V^(q+h)(Y)` of Hodge–Tate weight `h` for the decomposition group of `A` and a `Θ` semilinear over a section `ℚ̄_ℓ → k`, with `λ_h(u^* x) = Θ(u^* v)` for all `u : W → Y`. {lean New.Variety.exists_hasHodgeTateWeight}
- Smooth covers: a Galois covering `W → Z` over a domain `R`, with `W` proper and reduced and `Z` separated and smooth of relative dimension `d`, stays smooth of relative dimension `d` after base change to any field of characteristic 0 into which `R` injects. {lean New.Variety.IsGaloisCovering.smoothOfRelativeDimension_baseChange}
- Atlases: a proper scheme whose base change to a field `k` is smooth of dimension `d` has an atlas of dimension `d` on its `k`-points, and over a Noetherian `k` an atlas gives a charting. {lean New.Variety.hasAtlas_algPointsOf} {lean New.Variety.HasAtlas.exists_isCharting}
- Pull-backs compose: pulling a Hodge class back along `α ≫ β` is pulling back along `β`, then along `α`. {lean New.Variety.HodgeH.map_comp}

## Proof
1. Record the geometry: `Z` is smooth and proper, each cover is projective and reduced, and smooth of dimension `dim X` after base change to a field of characteristic 0, `Z` is charted, and `ε` embeds `ℂ` into `ℚ̄_ℓ`. {lean lines 444-451}
2. On levels `i` so deep that the words of `c` act through `T`, the Lefschetz formula and Atiyah–Bott reduce the claim to: `Σ_g (b c(τ))_g λ_h(u_g^* m_α^* x) = 0` for every `α` and Hodge class `x`. {lean lines 452-459}
3. By Hodge–Tate, `λ_h(u^* m_α^* x) = Θ(u^* v)` with `v` of weight `h`, in degree `q + h`, and `Θ` semilinear over `ε⁻¹`. {lean lines 460-463}
4. By the word identity the sum is `Σ_L ε⁻¹(c_L) Σ_g (b τ_L)_g Θ(u_g^* v) = Σ_g b_g Θ(u_g^* c(T) v)`, which is `0`, since `c(T)` kills `v`. {lean lines 464-472}

## About this proof
This is the Lefschetz side of the jump argument: a Hecke combination that kills the vectors of Hodge–Tate weight `h` in `ℓ`-adic cohomology gives, for every `b` in the Hecke algebra, an element `b c(τ)` whose Lefschetz sums vanish in weight `h`, given the word identity as a hypothesis. It is a chain of three reductions. The Lefschetz formula over marked pairs reduces `h`-null to the geometric local terms; half of Atiyah–Bott reduces those to Hodge–Tate images of pulled-back Hodge classes; the Hodge–Tate comparison writes each image as `Θ` of a pulled-back vector of weight `h`. The word identity then moves the combination onto `T`, where it kills that vector. Its user is the reading of Hodge–Tate jumps of an eigen-quotient (`jumpsRelAt_of_isEigenQuotient`).

## Not opened
- The proofs of the Lefschetz formula over marked pairs, of half of Atiyah–Bott, and of the Hodge–Tate comparison.
- The definitions of the Lefschetz local terms, the Hodge–Tate map `λ_h`, Hodge classes, the leg maps and the multiplication maps `m_α`, beyond the words above.
