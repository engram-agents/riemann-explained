## What this proof uses
- Standing assumptions: a CM field `E` with a primitive 5040th root of unity and `f` infinite places; filling data `S` of shape `𝔰` over `E` with `S.IsAdmissible`, size parameter `b = S.b ≥ 1` and level `M = S.M`; `ϱ` the number of hyperbolic planes, `n = ϱ + 1` the length of the frame, `k` the rank of `X₀`; a class `c`; whole numbers `r`, `l` with `r + l = k`. {lean New.Filling.IsFrameSet.encard_le_of_frameProducts_eq}
- The lattice: `L` is spanned over `Ô E` by the columns of `y g`, for a matrix `y` over `E` with `r` independent columns and `g ∈ GL_r(𝔸f E)`, and lies in `Λ ∩ X₀`, the lattice of `c` in `X₀`. The bound for its discriminant is `b^(n³ f)` (`discriminantBound`). {lean New.HasLeftInv} {lean New.colLattice} {lean New.Filling.finAdeleMatrix} {lean New.Filling.discriminantBound}
- Indices: `[·] = genIndex` is the generalised index of an idele, the inverse of the factor by which it scales Haar measure, and it is positive. `disc(L)` is the square root of `[det((y g)ᴴ (y g))]`. {lean New.genIndex} {lean New.genIndex_pos} {lean New.Filling.discriminant}
- Frame sets: a set `B` of terms `(c′, γ)` is a frame set for `c` when its terms are near, each lies over some block `(c, s, c′)`, and two of them whose frames agree after moves by elements of `U⁰_c`, the group of rational unipotent elements of level `M` for `c` that fix the standard frame, are equal. {lean New.Filling.IsFrameSet} {lean New.Filling.classUnipotent₀}
- Ranks and products: `Z(γ)` is the `n × n` matrix of products of the standard frame with its image under `γ`. A term `γ` of cell rank `j` (`HasCellRank`) meets three conditions; the one used here is that the leading minor of order `j` of `Z(γ)` is nonzero. {lean New.Filling.frameProducts} {lean New.Filling.HasCellRank} {lean New.leadingMinor}
- The moduli: `M` is the product of the two level primes, so `M ≠ 0`. For an `n × n` matrix `Z`, `μ` is `M` times the leading minor of order `j` of `Z`, and `μ′ = S.frameModulus j Z = M det(Y Yᴴ)`, `Y` the first `j` rows of `Z` completed by rows of `1`. {lean New.Filling.M} {lean New.Filling.frameModulus}
- Moduli as ideles (4.5.117): if the leading minor of order `j` of `Z` is nonzero, so is `μ′`; nonzero elements of `E` give ideles `μ`, `μ′`. {lean New.Filling.frameModulus_ne_zero} {lean New.principalIdele}
- The term lattice: `L_γ ⊆ Λ ∩ X₀` is the lattice of the `v` such that some vector of `v + M (Λ ∩ X)` is orthogonal to the frame of `γ` moved by the class representatives of `c` and `c′`, `X` the isotropic space. {lean New.Filling.termLattice}
- The discriminant is positive (4.5.239): a lattice of rank `r`, spanned by the columns of `y g` with `y` of `r` independent columns and `g` invertible, has `disc > 0`. {lean New.Filling.IsLatticeOfRank.discriminant_pos}
- Indices of near terms (4.5.376, 4.5.378): for a near term `γ` and any order `j ≤ ϱ + 1`, both `[μ]` and `[μ′]`, taken for `Z = Z(γ)`, are at most `b^(2 n³ f)`. {lean New.Filling.IsNear.genIndex_M_mul_leadingMinor_le} {lean New.Filling.IsNear.genIndex_frameModulus_le}
- Lifts of `L` (4.5.396): a frame set for `c` whose terms have cell rank `j` and one matrix of products `Z`, with `L` as above and `L ⊆ L_γ` for every term, has at most `disc(L)^(2ϱ) [μ]^(l n) b^(366 n⁴ f) [μ′]^(n ϱ)` terms. {lean New.Filling.IsFrameSet.encard_le_of_le_termLattice}
- The conclusion: a frame set `B` for `c` with a term `γ₀`, whose terms all have cell rank `j` and the matrix of products `Z(γ₀)`, with `L` as above, `disc(L) ≤ b^(n³ f)` and `L ⊆ L_γ` for every term, has at most `b^((366 n⁴ + 2 n³ (ϱ + l n + n ϱ)) f)` terms. {lean New.Filling.IsFrameSet.encard_le_of_frameProducts_eq}

## Proof
1. `b ≥ 1`. Put `C = b^(2 n³ f)`. {lean lines 495-496}
2. `disc(L) > 0`, as `L` is a lattice of rank `r`, and `disc(L)² ≤ (b^(n³ f))² = C`. {lean lines 497-501}
3. Take `Z = Z(γ₀)`. As `γ₀` has cell rank `j`, the leading minor of order `j` of `Z` is nonzero, and `M ≠ 0`; so `μ` and `μ′` are ideles. {lean lines 502-508}
4. `[μ]` and `[μ′]` are positive. As `γ₀` is near, each is at most `C`. {lean lines 509-512}
5. Lifts of `L` bound `B` by `disc(L)^(2ϱ) [μ]^(l n) b^(366 n⁴ f) [μ′]^(n ϱ)`. Every factor is nonnegative, so replace `disc(L)²`, `[μ]` and `[μ′]` by `C`. {lean lines 513-515}
6. Then `C^ϱ C^(l n) b^(366 n⁴ f) C^(n ϱ) = b^((366 n⁴ + 2 n³ (ϱ + l n + n ϱ)) f)`. {lean lines 516-518}

## About this proof
This is the bookkeeping after the three rounds. Lifts of `L` (4.5.396) bound a frame set with one cell rank and one matrix of products by a product of four factors, and three of them depend on the data: the discriminant of `L` and the indices of the two moduli `μ` and `μ′`. This lemma bounds `disc(L)²`, `[μ]` and `[μ′]` by one number, `C = b^(2 n³ f)`. For the discriminant this is the hypothesis `disc(L) ≤ b^(n³ f)`, squared. The moduli are built from the matrix of products of one term `γ₀`; its cell rank and `M ≠ 0` make them nonzero, and since `γ₀` is near, the index bounds for near terms apply. What is left is to add exponents: `2 n³` times `ϱ`, `l n` and `n ϱ`, plus `366 n⁴`. Its user is 4.5.398 (`IsFrameSet.encard_le`); by the comment that opens its proof, that proof fixes the cell rank and the matrix of products and then sorts in three rounds.

## Not opened
- The proofs of 4.5.117, 4.5.239, 4.5.376, 4.5.378 and 4.5.396.
- The definitions of near terms, blocks, moves, frames, cell rank, `U⁰_c`, the term lattice, the generalised index and the discriminant, beyond the words above.
