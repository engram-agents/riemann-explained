## What this proof uses
- Standing assumptions: a CM field `E` with a primitive 5040th root of unity, `f` infinite places and root discriminant `rd_E`; filling data `S` of shape `𝔰` over `E` with `S.IsAdmissible`, size parameter `b`, prime `N = π_N π̄_N` and `ϱ` hyperbolic planes; `I`, the index set of the coordinates of `X₀`, and `k = #I`; whole numbers `r`, `l` with `r + l = k`. {lean New.Filling.sum_discriminant_inv_le} {lean New.Shape.k}
- Classes and lattices: `S.Classes` is the finite set of double cosets of the finite adelic unitary group `Gf` of `I` under the rational points and the level of `S`; `Λ_c ∩ X₀` is the lattice of the class `c` in `X₀`. {lean New.Filling.Classes} {lean New.Filling.classLatticeX₀}
- Bounded lattices: the lattices `L` of rank `r` in a lattice `L₀` with `disc L ≤ H`, where `H = b^((ϱ + 1)³ f)` and `disc` is the discriminant of rank `r`. {lean New.Filling.BoundedDiscSublattice} {lean New.Filling.discriminantBound} {lean New.Filling.discriminant}
- The scale: `τ = b^(k f/4)`, and `τ ≥ 0` for admissible `S` (4.4.63, 4.5.424); `rd_E > 0`, as `E` is totally complex. {lean New.Filling.tailScale} {lean New.Filling.tailScale_nonneg} {lean New.rootDiscr_pos}
- The cosets (4.5.407): `P` is the set of cosets in `stdLevel`, the integral unitary matrices on `I`, of the subgroup of those whose row at the distinguished index `k₀` of the shape is congruent to that of `1` modulo `π_N`; by `S.IsAdmissible` it has at least `(N^k/b)^f` elements. {lean New.Filling.LatticeStabilizerCoset} {lean New.stdLevel}
- The form of `y` (4.5.406): for `u ∈ Gf` and `y ∈ stdLevel`, the weight of a lattice `L` in `u Ô^I`, the vectors `v` with `u⁻¹ v` integral, is `(disc L)^(−k)` if row `k₀` of `y⁻¹ u⁻¹` vanishes on `L` modulo `π_N`, and `0` otherwise. {lean New.Filling.discWeightIfRowVanishes} {lean New.Filling.unimodularLattice}
- Sums over translates (4.5.400): for a function `g` on the classes with values in `[0, ∞]`, a finite nonempty set `A` mapped into `Gf` by `α`, and `B ≥ 0`: if, for every `u ∈ Gf`, the sum of `g` over the classes of `u α(ξ)`, `ξ ∈ A`, is at most `#A · B`, then the sum of `g` over all classes is at most `#S.Classes · B`. {lean New.Filling.sum_classes_le_of_sum_translates_le}
- Representatives (4.5.410): for admissible `S`, `u ∈ Gf` and `φ ∈ P` with chosen element `φ̂`, the chosen representative of the class of `u φ̂` is `η u y` for a rational unitary `η` and some `y ∈ stdLevel` in the coset `φ`. {lean New.Filling.exists_mk_out_eq_embFin_mul}
- To the unimodular lattice (4.5.409): as `E` has a primitive 5040th root of unity, if the chosen representative of `c` is `η u y`, `η` rational and `y` integral, the sum of `(disc L)^(−k)` over the bounded lattices of rank `r` in `Λ_c ∩ X₀` is at most the sum of the weights of `y` over the bounded lattices of rank `r` in `u Ô^I`. {lean New.Filling.tsum_discriminant_inv_le_of_out_eq}
- The sum of weights (4.5.423): for `E` with a primitive 5040th root of unity, `P` finite, `u ∈ Gf`, an element `y_φ` of each coset `φ ∈ P`, and `r + l = k`, the sum over `φ` and the bounded lattices of rank `r` in `u Ô^I` of the weights of `y_φ` is at most `(N^f)^l H^(2ϱ + 6) (200 f k rd_E)^(f (k + 1) l) 2^k`. {lean New.Filling.sum_tsum_discWeightIfRowVanishes_le}
- The constant (4.5.428): for admissible `S`, `(N^f)^l H^(2ϱ + 6) (200 f k rd_E)^(f (k + 1) l) 2^k ≤ τ^(l + 1)/b^f`. {lean New.Filling.mul_rootDiscr_pow_le_tailScale_pow_div}
- The conclusion: the sum, over all classes `c` and all bounded lattices `L` of rank `r` in `Λ_c ∩ X₀`, of `(disc L)^(−k)` is at most `#S.Classes · τ^(l + 1)/N^(k f)`, the sum taken in `[0, ∞]`. {lean New.Filling.sum_discriminant_inv_le}

## Proof
1. Note `b > 0`, `N > 0`, `τ ≥ 0`, `H ≥ 0` and `rd_E > 0`. {lean lines 780-786}
2. `P` has at least `(N^k/b)^f > 0` elements, so it is finite and nonempty. {lean lines 787-791}
3. By sums over translates, with `φ ↦ φ̂` the chosen elements, it is enough to show for each `u ∈ Gf` that the sum over `φ ∈ P` of the sums for the classes of `u φ̂` is at most `#P · τ^(l + 1)/N^(k f)`. {lean lines 792-794}
4. By representatives, the class of `u φ̂` has the representative `η_φ u y_φ`, with `y_φ` in `φ`. {lean lines 795-799}
5. By the unimodular lattice, each class sum is at most the sum of the weights of `y_φ` over the bounded lattices in `u Ô^I`; by the sum of weights, the total over `φ` is at most `(N^f)^l H^(2ϱ + 6) (200 f k rd_E)^(f (k + 1) l) 2^k`. {lean lines 800-811}
6. By the constant, this is at most `τ^(l + 1)/b^f = (N^k/b)^f · τ^(l + 1)/N^(k f)`, which is at most `#P · τ^(l + 1)/N^(k f)`. {lean lines 812-822}

## About this proof
This bounds the sum of `(disc L)^(−k)` over all classes and all lattices `L` of rank `r`, that is of corank `l`, and discriminant at most `H` in the lattices of the classes. The sum over the classes is traded for an average over translates `u φ̂`, `φ` running over the at least `(N^k/b)^f` cosets `φ ∈ P`. For one `u`, each class lattice is replaced by the unimodular lattice `u Ô^I`, where a lattice counts only if the form of its coset vanishes on it modulo `π_N`. Summed over the cosets, these weights are at most a constant, which the sizes of `S` bound by `τ^(l + 1)/b^f`, and dividing by the number of cosets leaves `τ^(l + 1)/N^(k f)` per class. Its user is 4.5.583 (`sum_pairDiscriminant_inv_le`).

## Not opened
- The proofs of 4.5.400, 4.5.409, 4.5.410, 4.5.423, 4.5.424 and 4.5.428.
- The definitions of the classes, the level, `stdLevel`, the lattice stabilizer, `π_N`, the discriminant and the root discriminant, beyond the words above.
