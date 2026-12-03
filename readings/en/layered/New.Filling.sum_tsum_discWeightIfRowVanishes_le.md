## What this proof uses
- Standing assumptions: a CM field `E` with a primitive 5040th root of unity, `f` infinite places and root discriminant `rd_E`; filling data `S` of shape `𝔰` over `E`, with prime `N` and `ϱ` hyperbolic planes; `I`, the index set of the shape, and `k = #I`; `u` in the finite adelic unitary group `Gf` of `I`; whole numbers `r`, `l` with `r + l = k`. {lean New.Filling.sum_tsum_discWeightIfRowVanishes_le} {lean New.Shape.k} {lean New.Core.numInfPlaces}
- Bounded lattices: the lattices `L` of rank `r` in a lattice `L₀` with `disc L ≤ H`, where `H` is the discriminant bound of `S` and `disc` is the discriminant of rank `r`. {lean New.Filling.BoundedDiscSublattice} {lean New.Filling.discriminantBound}
- The cosets (4.5.407): `P` is the set of cosets in `stdLevel`, the integral unitary matrices on `I`, of the subgroup of those whose row at the distinguished index `k₀` is congruent to that of `1` modulo `π_N`; here `P` is finite. {lean New.Filling.LatticeStabilizerCoset}
- The weight of `y` (4.5.406): for `y ∈ stdLevel`, the weight of a lattice `L` in `u Ô^I`, the vectors `v` with `u⁻¹ v` integral, is `(disc L)^(−k)` if row `k₀` of `y⁻¹ u⁻¹` vanishes on `L` modulo `π_N`, and `0` otherwise. {lean New.Filling.discWeightIfRowVanishes} {lean New.Filling.unimodularLattice}
- Saturated lattices (4.5.252, 4.5.12): for a subspace `V` of `E^I`, `Λ_V` is the lattice of the adelic points of `V` in `u Ô^I`, and `disc Λ_V` its discriminant; `[Λ_V : L′]` is the index of a sublattice `L′` of finite index. {lean New.Filling.saturatedLattice} {lean New.Filling.sublatticeDiscriminant} {lean New.submoduleIndex}
- The weight of a subspace (4.5.419): it is `(disc Λ_V)^(−k−1)` if `V` has codimension `l`, and `0` otherwise. {lean New.Filling.subspaceDiscWeight}
- One lattice (4.5.421): let `y_φ` lie in the coset `φ` for each `φ ∈ P`, and `μ` be a whole number. Each bounded lattice `L` of rank `r` in `u Ô^I` has finite index in `Λ_V` for some `V` such that the sum over `φ` of the weights of `y_φ` on `L` is at most `(N^f)^l H^(μ + 2)` times the weight of `V` times `[Λ_V : L]^(−dim V − μ)`. {lean New.Filling.exists_sum_discWeightIfRowVanishes_le}
- Sublattice sums (4.5.422): for every subspace `V`, the sum of `[Λ_V : L′]^(−dim V − 2ϱ − 4)` over the sublattices `L′` of finite index in `Λ_V` is at most `2^k`. {lean New.Filling.tsum_index_saturatedLattice_le}
- Subspace sums (4.5.29): the sum of `(disc Λ_T)^(−k−1)` over the subspaces `T` of `E^I` of codimension `s` is at most `(200 f k rd_E)^(f (k + 1) s)`. {lean New.Filling.tsum_sublatticeDiscriminant_inv_le}
- The conclusion (4.5.423): for `P` finite and an element `y_φ` of each coset `φ ∈ P`, the sum over `φ` and the bounded lattices `L` of rank `r` in `u Ô^I` of the weights of `y_φ` on `L`, taken in `[0, ∞]`, is at most `(N^f)^l H^(2ϱ + 6) (200 f k rd_E)^(f (k + 1) l) 2^k`. {lean New.Filling.sum_tsum_discWeightIfRowVanishes_le}

## Proof
1. Let `C = (N^f)^l H^(2ϱ + 6)`. Each bounded lattice `L` will be sorted by a subspace `V` in whose lattice `Λ_V` it has finite index. {lean lines 606-609}
2. For a subspace `V`, give each sublattice `L′` of finite index in `Λ_V` the weight `[Λ_V : L′]^(−dim V − 2ϱ − 4)`. {lean lines 610-614}
3. By one lattice at `μ = 2ϱ + 4`, choose for each `L` a subspace `V_L` such that the sum over `φ` of the weights of `y_φ` on `L` is at most `C` times the weight of `V_L` times the weight of `L` in `Λ_{V_L}`. {lean lines 615-621}
4. The map `L ↦ (V_L, L)` to the pairs of a subspace and a sublattice of finite index in its lattice is injective, since its second part is `L`. {lean lines 622-628}
5. Exchange the finite sum over `φ` with the series over `L`, and bound each term by step 3. {lean lines 629-633}
6. By injectivity this is at most the series over all pairs `(V, L′)`, which is `C` times the sum over `V` of the weight of `V` times the sum of the weights of `L′`. {lean lines 634-637}
7. By sublattice sums, each inner sum is at most `2^k`. {lean lines 638-641}
8. The weight of `V` vanishes unless `V` has codimension `l`, where it is `(disc Λ_V)^(−k−1)`; by subspace sums with `s = l`, the sum over `V` is at most `(200 f k rd_E)^(f (k + 1) l)`. {lean lines 642-653}

## About this proof
This is the counting step behind the bound on inverse discriminants (4.5.429): it sums the weights of all bounded lattices of rank `r` in the unimodular lattice `u Ô^I` over all positions `φ` of the form. Each lattice `L` lies with finite index in the lattice `Λ_V` of a subspace `V`, of dimension `r` since `L` has rank `r`, so of codimension `l`. One lattice (4.5.421) prices `L` by its subspace and its index: the forms that vanish on `L` are few, at most a power of `N` times the index, and the discriminant of `L` is that of `Λ_V` times the index. Sorting the lattices by the pair `(V, L)` turns the sum into a sum over subspaces of a sum over sublattices. The index sum is at most `2^k` (by the proof comment of 4.5.422, through the ideal zeta sum at `2ϱ + 4`); the subspace sum is the height zeta function of the subspaces of codimension `l`, which converges at `k + 1` (4.5.29). Its user applies it after moving each class lattice into `u Ô^I` (4.5.409).

## Not opened
- The proofs of one lattice (4.5.421), of sublattice sums (4.5.422) and of subspace sums (4.5.29).
- The definitions of the filling data, the cosets, the discriminant of rank `r`, the saturated lattice and the discriminant bound, beyond the words above.
