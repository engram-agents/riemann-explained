## What this proof uses
- Standing assumptions: a CM field `E` with a primitive root of unity of order 5040; filling data `S` of shape `𝔰` over `E` with the standing hypotheses `S.IsAdmissible`; classes `c`, `c′`; a reduction `s`; two sets `T`, `T′` of rational points.
- The hypotheses: `T` and `T′` are stable, that is, invariant on both sides under the rational points of the Bessel unipotent group, and both lie in the remaining terms `Γ* = S.remainingTerms`. {lean New.Filling.IsStable} {lean New.Filling.remainingTerms}
- The conclusion: the product of the norms of the cut amplitude sums of `T` and of `T′` over `(c, s, c′)` is at most the sum, over pairs `(q, q′)` of a near representative of `T` and one of `T′` over `(c, s, c′)`, of `vol² · size(q) · size(q′)`, with `vol` the unipotent covolume and `size = S.termSize c c′`. {lean New.Filling.amplitudeSum}
- The size of a term: `size(γ) = τ² (D_j / (n_p G^k))^(1/2)`, with `j` the cell rank of `γ`, `D_j` its second moment, `G` its level gauge, `k` the rank of `X₀`, `n_p` the pair-count scale and `τ` the tail scale. {lean New.Filling.termSize}
- Near representatives: a `γ ∈ T` over `(c, s, c′)` that is near (some archimedean `y` and `γ⁻¹ y` are both reduced and of bounded size), is the chosen element of its double coset under the class unipotent groups, and has a cell rank; there are none unless `s` agrees. {lean New.Filling.nearRepresentativesOver}
- Size (4.5.525): for stable `T ⊆ Γ*`, classes `c`, `c′` and a reduction `s`, the norm of the cut amplitude sum of `T` over `(c, s, c′)` is at most the sum over the near representatives `γ` of `vol · size(γ)`. {lean New.Filling.enorm_amplitudeSum_le_tsum_termSize}
- The covolume (4.4.80): `vol = S.unipotentCovolume` is positive. {lean New.Filling.unipotentCovolume_pos}

## Proof
1. Bound each factor by Size (4.5.525): each norm is at most its sum of `vol · size(γ)` over near representatives. {lean lines 574-575}
2. The product of the two sums is the sum over pairs of the products, so it suffices to compare term by term. {lean lines 576-577}
3. Each term matches: `size(q) ≥ 0` and `vol > 0`, so `vol · size(q) · vol · size(q′) = vol² · size(q) · size(q′)`. {lean lines 578-583}

## About this proof
This is the product form of the size bound: the norms of two blocks of remaining terms, multiplied, are bounded by a double sum over pairs of near representatives. The proof applies Size (4.5.525) to each block and rearranges the product of two nonnegative sums. All the analytic work, that only near representatives count and each costs at most its size, is in Size. Its users bound the squared norm of one block by splitting it along links (4.5.607) and bound the second moment of the linked terms (4.5.609).

## Not opened
- The proof of Size (4.5.525).
- The definitions of the amplitude, the cell rank, the level gauge and the scales in the size, beyond the words above.
