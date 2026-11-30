## What this proof uses
- Standing assumptions: a CM field `E` with a primitive root of unity of order 5040 and `f` infinite places; filling data `S` of shape `𝔰` over `E` with the standing hypotheses `S.IsAdmissible` and prime `N`; a set `T` of rational points; a rank `j ≤ ϱ + 1`; classes `c`, `c′`; a reduction `s`.
- The hypotheses: `T` is stable under the rational Bessel unipotent group on both sides; every element of `T` has cell rank `j`; and no element of `T` over `(c, s, c′)` has cell rank `0`. {lean New.Filling.IsStable} {lean New.Filling.HasCellRank}
- Cell rank `j`: the flags of the frame `(e₁, …, e_ϱ, z)` and of its image share vectors from the index `j` on, `D_j ≠ 0`, and `𝗀 = termDisc` is nonzero exactly when `j = ϱ + 1`; here `D_l` are the leading minors of the matrix of products of the frame with its image. {lean New.Filling.termDisc}
- The conclusion: the norm of the cut amplitude sum of `T` over `(c, s, c′)` is at most the sum, over the `γ ∈ T` over `(c, s, c′)` that are near and chosen in their double coset (none unless `s` agrees), of `vol · orbitBound j (maxGauge j c c′ γ)`, with `vol` the unipotent covolume. {lean New.Filling.orbitBound} {lean New.Filling.maxGauge}
- The maximal gauge at cell rank `j` (4.5.95): for `γ` of cell rank `j`, `maxGauge j c c′ γ` is the larger of `N^f · minorNorm j γ` and `|𝗀(γ)|` (the product of the `|𝗀(γ)|_v`), divided by the product of the isotropic-row indices at `h_c⁻¹ γ h_c′` and at its inverse, `h_c` the class representative. {lean New.Filling.HasCellRank.maxGauge_eq}
- At the top rank (4.5.82): for `j = ϱ + 1` the isotropic-row index is `1` at every `k`. {lean New.Filling.isotropicRowsIndex_top}
- Blocks vanish unless `s` agrees (4.4.386): for stable `T`, if `s` does not agree the cut amplitude sum over `(c, s, c′)` is `0`. {lean New.Filling.amplitudeSum_eq_zero_of_not_agrees}
- Unchanged by unipotents (4.4.216 and an unnumbered lemma on the minors): the frame discriminant `|D_{ϱ+1}|² − N² |D_ϱ|²` and the leading minors are the same for `u⁻¹ γ u′` as for `γ`, `u`, `u′` in the rational Bessel unipotent group. {lean New.Filling.frameDisc_frameGram_inv_mul_mul_of_mem_besselU} {lean New.Filling.leadingMinor_frameGram_besselU_mul}
- The open cell (4.5.518): for stable `T` on which `𝗀 ≠ 0`, the cut block is at most `vol` times the sum over the near chosen terms over `(c, s, c′)` of `orbitBound (ϱ + 1) |𝗀(γ)|`. {lean New.Filling.enorm_amplitudeSum_le_orbitBound_top}
- Schur's test (4.5.520): for stable `T` of cell rank `j` with `|𝗀| ≤ N^f · minorNorm j` on `T` and no element of rank `0` over `(c, s, c′)`, the cut block is at most `vol` times the sum over the near chosen terms of `orbitBound j (maxGauge j c c′ γ)`. {lean New.Filling.enorm_amplitudeSum_le_of_termDiscNorm_le}
- Splitting a block (4.5.505): for any set `U`, the block of `T` is the sum of the blocks of `T ∩ Uᶜ` and `T ∩ U`. {lean New.Filling.amplitudeSum_eq_inter_compl_add_inter}

## Proof
1. If `s` does not agree, the block is `0` (4.4.386), so assume `s` agrees. {lean lines 660-664}
2. Let `K` be the set where `|𝗀| > N^f · minorNorm j`, and let the summand be `vol · orbitBound j (maxGauge j c c′ γ)` at near chosen `γ`, `0` elsewhere. {lean lines 665-669}
3. `K` is stable, as `𝗀` and the minors are unchanged by unipotents (4.4.216 and the minor lemma); so `T ∩ K` and `T ∩ Kᶜ` are stable. {lean lines 670-677}
4. On `K`, `𝗀 ≠ 0`. {lean lines 678-680}
5. On `T ∩ K`, the open cell (4.5.518) bounds the block. There `𝗀 ≠ 0` forces `j = ϱ + 1`; the indices are `1` (4.5.82) and `|𝗀|` is the larger term, so `maxGauge = |𝗀|` (4.5.95) and the summands agree. {lean lines 681-688}
6. On `T ∩ Kᶜ`, Schur's test (4.5.520) bounds the block. {lean lines 689-692}
7. Split the block along `K` (4.5.505), bound its norm by the sum of the two norms, and add the two bounds; the two index sets are disjoint and lie in `T` over `(c, s, c′)`, so their sum is at most the full one. As `s` agrees, that is the claimed sum. {lean lines 693-704}

## About this proof
This is the orbit bound: the cut amplitude block of a stable set of terms of one cell rank is at most the covolume times a sum over its near chosen terms of an explicit orbit bound at the maximal gauge. The proof cuts the terms by the size of `𝗀` against `N^f · minorNorm j`. Where `𝗀` is large the terms lie in the open cell, and the open-cell bound applies with gauge `|𝗀|`. Elsewhere Schur's test applies with the minor term, over the two indices, as gauge. The maximal gauge is exactly the larger of the two, so the two bounds join into one. Its user sorts terms by cell rank and applies this cell by cell (4.5.525).

## Not opened
- The proofs of the open-cell bound (4.5.518) and of Schur's test (4.5.520).
- The definitions of the orbit bound, the minor norm, the isotropic-row index, the amplitude and agreement of `s` (integral unipotent `u`, `u′` with `ū s = s ū′` have the same unipotent character), beyond the words above.
