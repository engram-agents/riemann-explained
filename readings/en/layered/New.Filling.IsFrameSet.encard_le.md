## What this proof uses
- Standing assumptions: a CM field `E` with a primitive 5040th root of unity and `f` infinite places; filling data `S` of shape `𝔰` over `E` with `S.IsAdmissible` and size parameter `b`; `ϱ` the number of hyperbolic planes, `n = ϱ + 1` the length of the frame, `k` the rank of `X₀`; a class `c`; whole numbers `r`, `l` with `r + l = k`. {lean New.Filling.IsFrameSet.encard_le} {lean New.Filling.Classes} {lean New.Shape.n}
- Classes: `U⁰_c` is the group of rational unipotent elements of level `M = S.M` for `c` that fix the standard frame. {lean New.Filling.classUnipotent₀}
- Frame sets: a set `B` of terms `(c′, γ)` is a frame set for `c` when its terms are near, each lies over some block `(c, s, c′)`, and two of them whose frames agree after moves by elements `u, u′` of `U⁰_c` are equal. A subset of a frame set is one (4.5.386). {lean New.Filling.IsFrameSet} {lean New.Filling.IsFrameSet.mono}
- The lattice: `L` has rank `r` (`IsLatticeOfRank`): it is spanned over `Ô E` by the columns of `y a`, for some matrix `y` over `E` with `r` independent columns and some `a ∈ GL_r(𝔸f E)`. It lies in `Λ ∩ X₀`, the lattice of `c` in `X₀`, and has discriminant at most `b^(n³ f)`. {lean New.Filling.discriminant} {lean New.Filling.discriminantBound} {lean New.HasLeftInv} {lean New.colLattice}
- The term lattice: `L_γ ⊆ Λ ∩ X₀` is the lattice of the `v` such that some vector of `v + M (Λ ∩ X)` is orthogonal to the frame of `γ`, taken in the lattice coordinates of `c` and `c′`, with `X` the isotropic space. {lean New.Filling.termLattice}
- Cell ranks: a term has cell rank `j`, one of the `ϱ + 2` values `0, …, ϱ + 1`, as defined in `HasCellRank`; and `ϱ + 2 ≤ b^(2f)` (4.5.389, `varrho_add_two_le_b_pow`). {lean New.Filling.HasCellRank}
- Matrices of products: `Z(γ) = (h(w_i, γ w_{i′}))`, with `h` the form of the space, the `n × n` matrix of products of the standard frame `w_1, …, w_n` with its image under `γ`. The terms of a frame set for `c` have at most `b^(270 n³ f)` distinct matrices `Z(γ)` between them (4.5.388). {lean New.Filling.frameProducts} {lean New.Filling.IsFrameSet.encard_range_frameProducts_le}
- One rank and one matrix (4.5.397, `encard_le_of_frameProducts_eq`): a nonempty frame set for `c` whose terms all have one cell rank `j` and one matrix of products, with `r + l = k` and `L = y a` as above, `L ⊆ Λ ∩ X₀` of discriminant at most `b^(n³ f)` and `L ⊆ L_γ` for every term, has at most `b^((366 n⁴ + 2 n³ (ϱ + l n + n ϱ)) f)` elements.
- Colouring (4.5.379): colour the elements of `A` with at most `N` colours so that elements of one colour are related by `R`. If every nonempty subset of `A` whose elements are pairwise related has at most `x` elements, then `A` has at most `N x` elements. {lean New.Filling.encard_le_of_encard_range_le}

## Proof
1. Note `b ≥ 1`; the count colours the terms by cell rank, then by matrix of products. {lean lines 534-535}
2. Write `L` as the lattice of the columns of `y a`, with `y` of independent columns. {lean lines 536-537}
3. Choose a cell rank for each term of `B`. {lean lines 538-538}
4. The chosen ranks take at most `ϱ + 2 ≤ b^(2f)` values (4.5.389). {lean lines 539-542}
5. Let `count = b^((366 n⁴ + 2 n³ (ϱ + l n + n ϱ)) f)`, the bound of 4.5.397. {lean lines 543-544}
6. A subset `D ⊆ B` of terms of one rank `j` is a frame set (4.5.386). Coloured by the matrix of products, it has at most `b^(270 n³ f)` colours (4.5.388), and each colour is at most `count` (4.5.397), so `D` has at most `b^(270 n³ f) count` elements (4.5.379). {lean lines 545-554}
7. Colouring `B` by the chosen rank (4.5.379) gives at most `b^(2f) b^(270 n³ f) count = b^((2 + 270 n³ + 366 n⁴ + 2 n³ (ϱ + l n + n ϱ)) f)`, and that exponent is at most `2000 n⁶ (l + 1) f`, with `b ≥ 1`. {lean lines 555-569}

## About this proof
This bounds a frame set for `c` whose terms each have a cell rank and whose lattices `L_γ` all contain one lattice `L` of corank `l` with bounded discriminant. The proof sorts in two rounds of the colouring lemma: first by the cell rank, at most `b^(2f)` choices, then by the matrix of products, at most `b^(270 n³ f)` choices, and 4.5.397 bounds the terms that share both. The exponents add, and the sum is absorbed into `2000 n⁶ (l + 1) f`. Its user is 4.5.399 (`encard_setOf_isNearTermAt_and_le_termLattice_le`), which counts the near terms at one label.

## Not opened
- The proofs of 4.5.379, 4.5.386, 4.5.388, 4.5.389 and 4.5.397.
- The definitions of near terms, blocks, moves, frames, cell rank, `U⁰_c` and the discriminant, beyond the words above.
