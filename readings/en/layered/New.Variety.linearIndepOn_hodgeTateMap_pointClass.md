## What this proof uses
- Standing assumptions: a prime `p`; an algebraically closed field `k` of characteristic `0` with an embedding in `ℚ̄_p`; a commutative ring `R` with `k` an `R`-algebra; a scheme `Y` over `R`; a number `n`. {lean New.Variety.EmbeddedInQpBar}
- The hypotheses: the points of `Y` in `k`-algebras have an atlas of dimension `n` (they are separated, and finitely many charts, each with exactly `n` étale coordinates, contain every field-valued point); and `Y` has a projective embedding over `R` with finitely many coordinates. {lean New.Variety.HasAtlas} {lean New.Variety.HasProjEmbedding}
- The conclusion: the Hodge–Tate map `λ_n` of weight `n` sends the set of distinct point classes `[z]` of degree `n`, over the `k`-points `z` of `Y`, to `k`-linearly independent elements. {lean New.Variety.linearIndepOn_hodgeTateMap_pointClass}
- Point classes: `[z]` is the class of `z` in the Hodge cohomology of degree `n` of the free abelian group on the points of `Y` in `k`-algebras, the image of a chosen class with support `z` and multiplicity `1` at `z` (of any class with support `z` if there is none). {lean New.Variety.pointClass}
- The Hodge–Tate map: `λ_h` is a `k`-linear map from the Hodge cohomology of a functor `F` from `k`-algebras to abelian groups to its cohomology on pairs. {lean New.Variety.hodgeTateMap} {lean New.Variety.PairH}
- A separating map: if a line bundle `L` embeds `Y` in projective space, for a `k`-point `z₀` and a finite set `T` of `k`-points there are a functor `W` on `k`-algebras and a map `j` from `W` to the points of `Y` such that, pulling back along `j` (on free abelian groups), `λ_n` does not kill the pull-back of `[z₀]`, and `[z]` dies for every `z ∈ T` with `[z] ≠ [z₀]`. {lean New.Variety.exists_map_separating_class}
- Naturality: for a map `α : F′ → F` of such functors and a Hodge class `ω` on `F`, `λ_h` of the pull-back of `ω` along `α` is the image of `λ_h ω` under the `k`-linear map `α` induces on the cohomology on pairs. {lean New.Variety.hodgeTateMap_map}
- Independence and spans (Mathlib): over a field, a family is linearly independent on a set when no member lies in the span of the others; a vector lies in the span of the image of a set when it is a combination over a finite subset. {lean linearIndepOn_iff_notMem_span} {lean Submodule.mem_span_image_iff_exists_fun}

## Proof
1. Write the projective embedding as a line bundle `L`, with finitely many coordinates, that embeds `Y`. {lean lines 634-635}
2. Suppose that some `λ_n([z])` is `Σ_{i ∈ S} b_i λ_n([i])` for a finite set `S` of `k`-points with `[i] ≠ [z]` and scalars `b_i ∈ k`; this is what a failure of independence gives. {lean lines 636-639}
3. Take the separating map `j` for `z₀ = z` and `T = S`. Pull-back along `j` kills each `[i]`, so by naturality and linearity the image of `λ_n([z])` on pairs is `Σ b_i λ_n(pull-back of [i]) = 0`; but it is `λ_n` of the pull-back of `[z]`, which is not `0`. {lean lines 640-646}

## About this proof
Distinct point classes stay linearly independent after the Hodge–Tate map. The proof argues by contradiction: a relation that writes the image of one class `[z]` through the images of other classes is pulled back along a map `j` that keeps `[z]` visible to `λ_n` and kills the other classes, so its right side becomes `0` and its left side does not. The work is in the separating map; this proof only applies it and the naturality of `λ_n`. Its user is the Woods Hole vanishing (`woods_hole`), which needs a linear form equal to `1` on the images of the point classes.

## Not opened
- The proofs of the separating map, of the naturality of `λ_n` and of the two Mathlib lemmas.
- The definitions of Hodge cohomology, the cohomology on pairs, the Hodge–Tate map, atlases, projective embeddings and point classes, beyond the words above.
