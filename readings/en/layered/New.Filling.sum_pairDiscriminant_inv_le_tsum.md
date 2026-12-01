## What this proof uses
- Standing assumptions: a CM field `E` with a primitive 5040th root of unity and `f` infinite places; filling data `S` of shape `𝔰` over `E` with the standing hypotheses `S.IsAdmissible` and size parameter `b`; `n = 𝔰.n`, `k` the rank of `X₀`; a class `c`, with `Λ ∩ X₀` the lattice of `c` in `X₀`; whole numbers `r`, `l` with `l ≤ n³` and `r + l = k`. {lean New.Filling.sum_pairDiscriminant_inv_le_tsum} {lean New.Filling.Classes} {lean New.Shape.k} {lean New.Shape.n}
- The common lattice: for terms `γ`, `γ′` from `c′` to `c`, with lattices `L_γ`, `L_γ′`, `L₁₂` is the part of `L_γ ∩ L_γ′` in the subspace of `X₀` that the terms share, and `disc(γ, γ′)` is its discriminant as a lattice of that dimension. {lean New.Filling.pairLattice} {lean New.Filling.pairDiscriminant} {lean New.commonLink} {lean New.Filling.termLattice}
- Bounded-discriminant pairs (4.5.581): the near pairs `(γ, γ′)` over `c`, `c′`, two near, chosen terms with a cell rank over one block `(c, s, c′)` with agreeing `s`, whose common subspace has dimension `k − l` and whose common lattice `L₁₂` has `disc(γ, γ′) ≤ b^(n³ f)`. {lean New.Filling.boundedDiscNearPairs} {lean New.Filling.discriminantBound}
- Bounded lattices of `c` (4.5.580): the lattices `L ⊆ Λ ∩ X₀` of rank `r` with `disc L ≤ b^(n³ f)`. {lean New.Filling.ClassBoundedDiscLattice} {lean New.Filling.discriminant}
- Labels: the elements `t` of the reduced image of the Bessel subgroup. A term `(c′, γ)` is near at `t` when `γ` is near and chosen, has a cell rank, and `h_c⁻¹ γ h_c′` (`h_c` from a chosen representative of `c`) is integral with some reduction `s = ρ t`, `ρ` the chosen representative of `s B`, `B` that image. {lean New.Filling.reducedImage} {lean New.Filling.IsNearTermAt}
- Labelled pairs (4.5.578, 4.5.579): a near pair over an agreeing block has a label `t` at which both terms are near terms; `L₁₂` lies in `L_γ`, in `L_γ′` and in `Λ ∩ X₀`, with rank the dimension of the shared subspace. {lean New.Filling.IsLabelledPair} {lean New.Filling.exists_isLabelledPair_of_isNearPairOverAgreeingBlock}
- Fibres (4.5.576): if each index `i` is related by `R` to some `y` with `v(i) = w(y)`, and at most `x` indices are related to each `y`, then `Σ_i v(i) ≤ (Σ_y w(y)) · x`, in `[0, ∞]`. {lean New.Filling.tsum_le_tsum_mul_of_encard_le}
- Terms over a lattice (4.5.399): for a label `t` and a lattice `L ⊆ Λ ∩ X₀` of rank `r`, `r + l = k`, with `disc L ≤ b^(n³ f)`, at most `b^(2000 n⁶ (l + 1) f)` terms `(c′, γ)` are near at `t` with `L ⊆ L_γ`. {lean New.Filling.encard_setOf_isNearTermAt_and_le_termLattice_le}
- Exponents (4.5.577, 4.4.189): for `n > 0` and `l ≤ n³`, `2 · 2000 n⁶ (l + 1) f ≤ 10⁵ n⁹ f`; and `b^e ≤ τ = b^(k f/4)` for every `e ≤ 10⁵ n⁹ f`. {lean New.Filling.two_mul_count_exponent_le} {lean New.Filling.pow_le_tailScale} {lean New.Filling.tailScale}
- The conclusion: the sum over all classes `c′` and all bounded-discriminant pairs of corank `l` (rank `k − l`) over `c`, `c′` of `disc(γ, γ′)^(−k)` is at most the number of labels, times the sum of `(disc L)^(−k)` over the bounded lattices of rank `r` of `c`, times `τ`, in `[0, ∞]`. {lean New.Filling.sum_pairDiscriminant_inv_le_tsum}

## Proof
1. For a label `t` and a bounded lattice `L` of rank `r`, let `terms(t, L)` be the terms `(c′, γ)` near at `t` with `L ⊆ L_γ`. {lean lines 133-136}
2. Sending a pair `(γ, γ′)` over `c′` to `((c′, γ), (c′, γ′))` is injective, and the double sum over `c′` and the pairs is one sum over both. {lean lines 137-145}
3. Apply the fibre bound with `x = τ`: a pair is related to `(t, L)` when both its terms lie in `terms(t, L)`, and `(t, L)` has weight `(disc L)^(−k)`. {lean lines 146-148}
4. Each pair is related to some `(t, L)` of its weight: `r` is the dimension of the shared subspace, the label comes from 4.5.579, and `L = L₁₂`, a bounded lattice of rank `r` (its discriminant bound is the pair's), lies in `L_γ` and `L_γ′`. {lean lines 149-158}
5. The pairs related to `(t, L)` inject into `terms(t, L)²`, so there are at most `(b^e)² = b^(2e) ≤ τ`, `e = 2000 n⁶ (l + 1) f`, by 4.5.399, 4.5.577 and 4.4.189. {lean lines 159-174}
6. The sum over the `(t, L)` of `(disc L)^(−k)` is the number of labels times the sum over the bounded lattices. {lean lines 175-175}

## About this proof
This bounds the pairs over `c` and all `c′` by the lattices of rank `k − l` in `Λ ∩ X₀`. Each pair is sent to its label and its common lattice, which has the pair's weight. The pairs sent to one label and lattice have both terms among the near terms at that label whose lattice contains it; by 4.5.399 there are at most `b^(2000 n⁶ (l + 1) f)` of these, so at most the square of that number of pairs, and, as `l ≤ n³` (4.5.577, 4.4.189), that square is at most `τ`. Its user is the count of near pairs over all classes (`sum_pairDiscriminant_inv_le`, 4.5.583).

## Not opened
- The proofs of the labelled pair, the count of terms over a lattice, the exponent bounds and the fibre bound.
- The definitions of near and chosen terms, cell rank, blocks and agreement, the lattices `L_γ` and `Λ ∩ X₀`, the discriminant and the reduced image, beyond the words above.
