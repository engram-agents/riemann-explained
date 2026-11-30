## What this proof uses
- Standing assumptions: a CM field `E` with a primitive root of unity of order 5040; filling data `S` of shape `𝔰` over `E` with the standing hypotheses `S.IsAdmissible`; a set `T` of rational points; classes `c`, `c′`; a reduction `s`.
- The hypotheses: `T` is stable, invariant on both sides under the rational points of the Bessel unipotent group, and lies in the remaining terms `Γ*`: the `γ` with `𝗀(γ) ≠ 0`, and those with `𝗀(γ) = 0` that move `⟨e₁, …, e_ϱ⟩` and on which the unipotent character agrees. {lean New.Filling.IsStable} {lean New.Filling.remainingTerms}
- The conclusion: the norm of the cut amplitude sum of `T` over `(c, s, c′)` is at most the sum, over the near representatives `γ` of `T` over `(c, s, c′)`, of `vol · size(γ)`, with `vol` the unipotent covolume and `size = S.termSize c c′`. {lean New.Filling.amplitudeSum}
- Near representatives: a `γ ∈ T` over `(c, s, c′)` that is near, is the chosen element of its double coset under the class unipotent groups, and has a cell rank; there are none unless `s` agrees. {lean New.Filling.nearRepresentativesOver}
- The size of a term: the orbit bound at its cell rank `j` and its maximal gauge, `orbitBound j (maxGauge j c c′ γ)`. {lean New.Filling.termSize}
- The cell rank (4.5.284): the index `j ≤ ϱ + 1` of the cell of `γ`, when `γ` has one. {lean New.Filling.cellRank}
- Splitting into fibres (4.5.523): for any function `f` on rational points, the norm of the cut block of `T` is at most the sum over `i` of the norms of the cut blocks of `T ∩ f⁻¹{i}`. {lean New.Filling.enorm_amplitudeSum_le_tsum_fibre}
- Cells are stable (4.4.217): for `u`, `u′` in the rational Bessel unipotent group, `u⁻¹ γ u′` has cell rank `i` exactly when `γ` does. {lean New.Filling.isStable_hasCellRank}
- A cell rank for every remaining term (4.5.524): each `γ ∈ Γ*` has the cell rank `S.cellRank γ`. {lean New.Filling.hasCellRank_cellRank_of_mem}
- Rank zero is excluded (4.4.576): an element with a norm-one pair from index `0` (the flags of the frame and of its image share, at every index, a vector with leading coefficients `ζ`, `1`, `ζ ζ̄ = 1`) is not a remaining term. {lean New.NormOnePairOccursFrom.notMem_remainingTerms}
- The orbit bound (4.5.521): if `T` is stable, all its elements have cell rank `j`, and none over `(c, s, c′)` has cell rank `0`, then the cut block of `T` is at most the sum, over the near `γ ∈ T` over `(c, s, c′)` that are chosen in their double coset (none unless `s` agrees), of `vol · orbitBound j (maxGauge j c c′ γ)`. {lean New.Filling.enorm_amplitudeSum_le_orbitBound}

## Proof
1. Split the block of `T` by cell rank (4.5.523), and sort the right-hand sum by cell rank too, so it suffices to compare the two sides for each `j`. {lean lines 751-755}
2. `T` is stable and cell rank is unchanged by `γ ↦ u⁻¹ γ u′` (4.4.217), so the part `T_j` of `T` of cell rank `j` is stable. {lean lines 756-763}
3. Each element of `T_j` has cell rank `j` (4.5.524), and none over `(c, s, c′)` has cell rank `0`, because a rank-0 element has a norm-one pair from index `0` and so is not a remaining term (4.4.576). {lean lines 764-769}
4. The orbit bound (4.5.521) bounds the block of `T_j` by its sum over the near chosen terms. {lean lines 770-770}
5. Those terms are near representatives of `T` of cell rank `j`, and their summand is `vol · size(γ)`; they enter the `j`-th part of the right side at most once, so the sum is at most that part. {lean lines 771-785}

## About this proof
This is the size bound: the cut amplitude block of a stable set of remaining terms is at most the covolume times the sum of the sizes of its near representatives. The proof sorts the terms by the cell they lie in, applies the orbit bound (4.5.521) cell by cell, and recognises its terms as the near representatives of that cell. Stability passes to each cell because cells are unions of unipotent double cosets, and cell rank `0` never occurs among remaining terms. The analytic content, the open cell and Schur's test, sits in the orbit bound. Its user takes the product of two such bounds (4.5.606).

## Not opened
- The proof of the orbit bound (4.5.521).
- The definitions of the cells, the maximal gauge, the orbit bound and the amplitude, beyond the words above.
