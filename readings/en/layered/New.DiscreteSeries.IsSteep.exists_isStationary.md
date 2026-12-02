## What this proof uses
- Standing assumptions: finite index sets `n`, `m` and `X`; signs `ε` on `n` and `η` on `m`, and the unitary groups `U(ε)`, `U(η)` of these forms; doubled Harish-Chandra parameters `l` for `U(ε)` and `k` for `U(η)`, with integer weights `μ`, `μ′` of their lowest `K`-types, also read as diagonal matrices. {lean New.HCParam.lowestKType} {lean New.DiscreteSeries.intDiagonal}
- The hypotheses: numbers `L`, `L′`, `j₀ ≥ 1` with `L = L′ + 2 j₀ − 1`; bijections `σ` of `X` plus `L` indices with `n`, `σ′` of `X` plus `L′` with `m`; `l` steep for `σ` and a real `B ≥ 1`; on `X` the signs `η` are `+1` and `μ′` is `0`; on the other `L′` coordinates of `m` the signs `η` are `+, −, …` and `μ′` increases strictly within `[0, B′]`, `B′ ≥ 0`. {lean New.DiscreteSeries.IsSteep.exists_isStationary}
- The conclusion (8.1.161): there is a stationary position `(v, i₀)` of `U(η)` in `U(ε)` for `l`, `k`, `σ`, `σ′` with `j₀` vectors, `v_(j₀)` has norm `(−1)^(L′)`, and the entries of `v`, of `i₀` and of `μ^r v₁`, `r ≤ 2 j₀ − 2`, have modulus at most `(3B + B′)^L`.
- Steep (8.1.3): through `σ`, on `X` the sign `ε` is `+1` and `μ` is `0`; on the other `L` coordinates the signs alternate, starting with `+1`, and `μ` decreases strictly within `[−3B, −B]`. {lean New.DiscreteSeries.IsSteep}
- A position (8.1.83): the columns `v₁, …, v_(j₀)` of `v` are independent, their products for the form `ε` vanish except that `v_(j₀)` has norm `±1`, `i₀` is an isometry of `(ℂ^m, η)` into their orthogonal complement, and `|n| = |m| + 2 j₀ − 1`. {lean New.DiscreteSeries.IsPosition}
- Stationary (8.1.86): moreover `μ` takes `v_j` to `v_(j+1)` for `j < j₀`, `i₀† μ i₀ = μ′` with `i₀†` the adjoint for the two forms, and `i₀` is the identity on `ℂ^X`. {lean New.DiscreteSeries.IsStationary} {lean New.DiscreteSeries.formAdjoint}
- Opposite nodes (8.1.116): decreasing reals `μ₁ > μ₂ > …`, the nodes `λ`, all below increasing reals `μ′₁ < μ′₂ < …`, the nodes `λ′`. {lean New.DiscreteSeries.AreOppositeNodes}
- Separated nodes (8.1.134), with a bound `D ≥ 1`: any two of the nodes differ by at least `1`, each `λ` lies within `D` of every `λ′`, and `|λ| ≤ D`. {lean New.DiscreteSeries.AreSeparatedNodes}
- The vectors (8.1.117, 8.1.140, 8.1.141): with `p` and `q` the monic polynomials with roots the `λ` and the `λ′`, a polynomial `F` gives the vector `[F]` with entries `F(λ) |p′(λ) q(λ)|^(−1/2)`; the matrix `v` has the columns `[T^r q]`, `r < j₀`, extended by `0` on `X`; `i₀` is `1` on `ℂ^X` and sends the other basis vector at a node `λ′` to a positive multiple of `[q / (T − λ′)]`. {lean New.DiscreteSeries.polyVec} {lean New.DiscreteSeries.positionVec} {lean New.DiscreteSeries.positionIsometry}
- A position from steepness (8.1.156): if `l` is steep, the nodes are opposite, `L = L′ + 2 j₀ − 1`, and `η` is `+1` on `X` and `+, −, …` on the other coordinates, then `(v, i₀)` is a position. {lean New.DiscreteSeries.IsSteep.isPosition}
- The products of the columns (8.1.154): under the same hypotheses on `l` and the nodes, the product of `[T^r q]` and `[T^s q]`, `r, s < j₀`, for the form `ε` is `(−1)^(L′)` if `r + s = 2 j₀ − 2` and `0` otherwise. {lean New.DiscreteSeries.IsSteep.gram_positionVec}
- The shift (8.1.157): if `μ` is the nodes `λ` on the other coordinates, it takes each of the first `j₀ − 1` columns of `v` to the next, as `μ [F] = [T F]`. {lean New.DiscreteSeries.intDiagonal_mul_positionVec}
- The compression (8.1.159): if `μ` and `μ′` vanish on `X` and are the nodes `λ` and `λ′` on the other coordinates, then `μ i₀ = i₀ μ′ + v C` for some matrix `C`. {lean New.DiscreteSeries.exists_intDiagonal_mul_positionIsometry}
- The adjoint (8.1.160): in a position, if `H i₀ = i₀ H′ + v C` for matrices `H`, `H′`, then `i₀† H i₀ = H′`. {lean New.DiscreteSeries.IsPosition.formAdjoint_mul_mul_eq}
- The identity on `X` (8.1.144): the columns of `i₀` at `X` are the basis vectors at `X`. {lean New.DiscreteSeries.positionIsometry_apply_inl}
- The bounds (8.1.149, 8.1.150, 8.1.158): for separated nodes with bound `D` and `L = L′ + 2 j₀ − 1`, the entries of `v` and of `i₀`, and, if `μ` is the nodes `λ` on the other coordinates, those of `μ^r v₁` for `r ≤ 2 j₀ − 2`, have modulus at most `D^L`. {lean New.DiscreteSeries.AreSeparatedNodes.norm_positionVec_le} {lean New.DiscreteSeries.AreSeparatedNodes.norm_positionIsometry_le} {lean New.DiscreteSeries.AreSeparatedNodes.norm_pow_mulVec_positionVec_le}

## Proof
1. Let the nodes `λ` and `λ′` be the weights `μ` and `μ′` on the other `L` and `L′` coordinates, read as reals. {lean lines 713-714}
2. By steepness each `λ` lies in `[−3B, −B]`, and by hypothesis each `λ′` lies in `[0, B′]`. {lean lines 715-716}
3. The nodes are opposite: the `λ` decrease by steepness, the `λ′` increase by hypothesis, and `λ ≤ −B < 0 ≤ λ′`. {lean lines 717-720}
4. Two distinct integers differ by at least `1`. {lean lines 721-723}
5. The nodes are separated with `D = 3B + B′ ≥ 1`: distinct nodes are distinct integers, any `λ` and `λ′` differ by at most `3B + B′`, and `|λ| ≤ 3B`. {lean lines 724-730}
6. Let `v` have the columns `[T^r q]`, `r < j₀`. {lean lines 731-731}
7. Let `i₀` be `1` on `ℂ^X` with the scaled `[q / (T − λ′)]` as its other columns. {lean lines 732-732}
8. By 8.1.156, `(v, i₀)` is a position. {lean lines 733-733}
9. By 8.1.159, `μ i₀ = i₀ μ′ + v C` for some `C`, as both weights vanish on `X`. {lean lines 734-736}
10. The position is stationary: `μ` shifts the columns by 8.1.157, `i₀† μ i₀ = μ′` by 8.1.160 and step 9, and `i₀` is the identity on `ℂ^X` by 8.1.144. {lean lines 737-741}
11. The three bounds follow from 8.1.149, 8.1.150 and 8.1.158 with `D = 3B + B′` from step 5. {lean lines 742-744}
12. The norm of `v_(j₀)` is the product of `[T^(j₀−1) q]` with itself, which is `(−1)^(L′)` by 8.1.154, as `2 (j₀ − 1) = 2 j₀ − 2`. {lean lines 745-745}

## About this proof
This is where the stationary position is built by hand. Each coordinate of `ℂ^n` outside `X` is a node `λ`, and a polynomial `F` becomes the vector `[F]` of its values at the nodes, weighted by `|p′(λ) q(λ)|^(−1/2)`. Then `μ` acts as multiplication by `T`, so the columns `[q], [T q], …` form a chain that `μ` shifts. With the alternating signs, the form becomes `(−1)^(L′)` times the sum of the residues of `F G / (p q)` at the roots of `p`, so products vanish by degree, except one. A small case shows the sign: `L′ = 1`, `j₀ = 1`, `L = 2`, nodes `−1`, `−2` and `0`. Then `v₁ = [q]` has the squared entries `|λ| / |p′(λ)|`, that is `1` and `2`, and the signs `+, −` give the norm `1 − 2 = −1 = (−1)^(L′)`. The bound `(3B + B′)^L` holds because the denominator `|p′(λ)|` is at least `1`, the nodes being distinct integers, and what remains is a power of `|λ|` times a square root of node differences, each at most `D = 3B + B′`. Its users are the stationary point (4.3.263) and its unitary form (8.1.263).

## Not opened
- The proofs of 8.1.144 to 8.1.160 used here.
- The definitions of doubled Harish-Chandra parameters, lowest `K`-types, the unitary groups and the sign forms, beyond the words above.
