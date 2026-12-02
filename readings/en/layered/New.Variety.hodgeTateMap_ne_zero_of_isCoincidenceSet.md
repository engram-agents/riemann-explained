## What this proof uses
- Standing assumptions: a prime `p` and a field `k` of characteristic `0` with an embedding in `ℚ̄_p`; a number `n`; a functor `O` from `k`-algebras to sets, separated, every field-valued point of which lies in a chart with `n` étale coordinates; a map `proj` from `O` to projective space `ℙ^n` over `k` (which has an atlas of dimension `n`). {lean New.Variety.hodgeTateMap_ne_zero_of_isCoincidenceSet} {lean New.Variety.EmbeddedInQpBar}
- Point classes and the Hodge–Tate map: `[z]` is the image of a chosen class with support `z` and multiplicity `1`, for a `k`-point `z`, in the Hodge cohomology of degree `n` of the free abelian group on the points; `λ_h` is the `k`-linear Hodge–Tate map from the Hodge cohomology of a functor `F` from `k`-algebras to abelian groups to its cohomology on pairs. {lean New.Variety.pointClass} {lean New.Variety.hodgeTateMap} {lean New.Variety.PairH}
- Coincidence sets (`IsCoincidenceSet`): a finite set `T` of `k`-points of `O` is the reduced fibre of `proj` over a `k`-point `Q` when its points lie over `Q`, every field-valued point over `Q` comes from a point of `T`, and every `k[ε]`-valued point over `Q` (`ε² = 0`) is constant, the image of its base point. {lean New.Variety.IsCoincidenceSet}
- Pulling back a point class (`map_pointClass_eq_sum`): if `T` is the reduced fibre of `proj` over `Q`, pull-back along `proj` sends `[Q]` to `Σ_{y ∈ T} [y]`. {lean New.Variety.map_pointClass_eq_sum}
- Restriction to pairs (`PairRestrictBijective`): for the free abelian group on the points of a chart-covered functor, restriction from the cohomology on `p`-adic tests, with coefficients `genericCoeff`, to the cohomology on pairs is bijective in every degree. {lean New.Variety.IsChartCovered.pairRestrictBijective} {lean New.Variety.PairRestrictBijective}
- Its two consequences: then restriction to pairs is injective in each degree, and each `λ_h(ω)`, for `ω` a Hodge class of degree `q`, is the restriction to pairs of a class of degree `q + h` on `p`-adic tests. {lean New.Variety.PairRestrictBijective.injective_restrictToPairs} {lean New.Variety.PairRestrictBijective.exists_hodgeTateMap_eq}
- Naturality: for a map `α` of functors, restriction to pairs and `λ_h` both commute with pull-back along `α`, the pull-back on pairs being the map `α` induces there. {lean New.Variety.restrictToPairs_map} {lean New.Variety.hodgeTateMap_map}
- Nonvanishing on `ℙ^n` (`hodgeTateMap_pointClass_ne_zero`): for every `k`-point `z` of `ℙ^n`, `λ_n([z]) ≠ 0`. {lean New.Variety.projSpace.hodgeTateMap_pointClass_ne_zero}
- The data: pull-back along `proj` is injective on the cohomology on `p`-adic tests with coefficients `genericCoeff` in degree `n + n`; `T` is the reduced fibre of `proj` over a `k`-point `Q`; and every `y ∈ T` has `[y] = c`, for a Hodge class `c` of degree `n` on `O`. {lean New.Variety.hodgeTateMap_ne_zero_of_isCoincidenceSet}
- The conclusion: `λ_n(c) ≠ 0`. {lean New.Variety.hodgeTateMap_ne_zero_of_isCoincidenceSet}

## Proof
1. Suppose `λ_n(c) = 0`. {lean lines 500-500}
2. `ℙ^n` is chart-covered, so `λ_n([Q])` is the restriction to pairs of a class `ξ` of degree `n + n` on `p`-adic tests. {lean lines 501-504}
3. `λ_n` kills `Σ_{y ∈ T} [y]`, as each `[y]` is `c`. {lean lines 505-506}
4. Restricted to pairs, the pull-back of `ξ` along `proj` is, by naturality twice, `λ_n` of the pull-back of `[Q]`, that is `λ_n(Σ_{y ∈ T} [y]) = 0`. Restriction to pairs is injective on `O`, so the pull-back of `ξ` is `0`, and `ξ = 0` by the injectivity along `proj`. {lean lines 507-510}
5. Then `λ_n([Q])` is the restriction of `0`, so `0`, against the nonvanishing on `ℙ^n`. {lean lines 511-511}

## About this proof
This is the step that transports the nonvanishing of the Hodge–Tate map from projective space to `O`: if all points of a reduced fibre of `proj` share one class `c`, then `λ_n(c) ≠ 0`, given the injectivity of pull-back along `proj`. The class `[Q]` pulls back to the sum of the classes of the fibre, so if `λ_n` killed `c` it would kill the pull-back of `[Q]`. Pull-back along `proj` is assumed injective only on `p`-adic tests, not on pairs, where `λ_n([Q])` and its pull-back live. The proof lifts `λ_n([Q])` to a class `ξ` on `p`-adic tests, where restriction to pairs is bijective for both functors, and uses the injectivity there. Its user is the separating map (`exists_map_separating_class`), where the injectivity along `proj` comes from a Noether normalisation.

## Not opened
- The proofs of restriction to pairs, naturality, pulling back a point class and the nonvanishing on `ℙ^n`.
- The definitions of Hodge cohomology, cohomology on `p`-adic tests and on pairs, `genericCoeff`, point classes and `λ_h`, beyond the words above.
