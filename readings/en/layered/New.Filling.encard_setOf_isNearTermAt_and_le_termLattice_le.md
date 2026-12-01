## What this proof uses
- Standing assumptions: a CM field `E` with a primitive 5040th root of unity and `f` infinite places; filling data `S` of shape `𝔰` over `E` with the standing hypotheses `S.IsAdmissible` and size parameter `b`; `n = 𝔰.n`, `k` the rank of `X₀`; a class `c`, with `Λ ∩ X₀` the lattice of `c` in `X₀`; a label `t`; whole numbers `r`, `l` with `r + l = k`. {lean New.Filling.encard_setOf_isNearTermAt_and_le_termLattice_le} {lean New.Filling.Classes} {lean New.Shape.k}
- The lattice: `L ⊆ Λ ∩ X₀` has rank `r` and discriminant at most `b^(n³ f)`. {lean New.Filling.discriminant} {lean New.Filling.discriminantBound}
- Classes: `h_c` comes from a chosen representative of the class `c`, and `U⁰_c` is the group of rational unipotent elements of level `M` for `c` that fix the standard frame. {lean New.Filling.classRep} {lean New.Filling.classUnipotent₀}
- Labels and near terms: the labels `t` are the elements of the reduced image of the Bessel subgroup. A term `(c′, γ)` is near at `t` when `γ` is near, is the chosen element of its double coset `U⁰_c γ U⁰_c′`, has a cell rank, and `h_c⁻¹ γ h_c′` is integral with some reduction `s = ρ t`, `ρ` the chosen representative of `s B`, `B` that image. {lean New.Filling.IsNearTermAt} {lean New.Filling.reducedImage}
- The term lattice: `L_γ ⊆ Λ ∩ X₀` is the lattice of the `v` such that some vector of `v + M (Λ ∩ X)` is orthogonal to the frame of `γ`, taken in the lattice coordinates of `c` and `c′` (the frame of `h_c⁻¹ γ h_c′`), `X` the isotropic space and `M` the level. {lean New.Filling.termLattice}
- Frame sets: a set of terms `(c′, γ)` is a frame set for `c` when its terms are near, each lies over some block `(c, s, c′)`, and two of them whose frames agree after moves by elements `u, u′` of `U⁰_c` are equal. {lean New.Filling.IsFrameSet}
- Frames over a lattice (4.5.398): for a frame set whose terms each have a cell rank and satisfy `L ⊆ L_γ`, with `L` as above, the set has at most `b^(2000 n⁶ (l + 1) f)` elements. {lean New.Filling.IsFrameSet.encard_le}
- Labels separate (4.5.98): if two near terms at the same label `t` have frames that agree after moves by `u, u′ ∈ U⁰_c`, they are equal. {lean New.Filling.IsNearTermAt.eq_of_frameImage_eq}
- The conclusion: at most `b^(2000 n⁶ (l + 1) f)` terms `(c′, γ)` are near at `t` with `L ⊆ L_γ`. {lean New.Filling.encard_setOf_isNearTermAt_and_le_termLattice_le}

## Proof
1. Let `T` be the set of terms `(c′, γ)` near at `t` with `L ⊆ L_γ`. {lean lines 592-593}
2. Each term of `T` is near (`IsNear`), lies over a block `(c, s, c′)`, and has a cell rank, all read off from being near at `t`. {lean lines 594-602}
3. As terms at one label are determined by their frames modulo moves (4.5.98), `T` is a frame set for `c`. {lean lines 603-605}
4. Frames over a lattice (4.5.398) then bounds the number of elements of `T`. {lean lines 606-606}

## About this proof
This counts the near terms at one label whose lattices contain a given lattice `L` of corank `l`. It is a wrapper: the terms at one label form a frame set, because two of them with the same frame up to moves are equal (4.5.98), and frame sets are counted over a lattice by 4.5.398. Its user is the bound on the sum, over all `c′` and the near pairs over `c`, `c′` of corank `l` and bounded discriminant (`sum_pairDiscriminant_inv_le_tsum`, 4.5.582).

## Not opened
- The proofs of 4.5.398 and 4.5.98.
- The definitions of near terms, chosen elements, blocks, cell rank, frames, moves, `U⁰_c`, the discriminant and the reduced image, beyond the words above.
