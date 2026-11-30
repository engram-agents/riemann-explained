## What this proof uses
- Standing assumptions: a valuation domain `O` of characteristic `0`; a Frobenius cycle `T` with `N` letters over a local ring `W` whose residue field has `q = P^N` elements, `P` a power of the prime `p`; forms with `k` variables and degree `n` in each letter; a finite set `X` of representatives; index sets `J : I ≅ exponents × H`; edges `𝓔` between the representatives.
- Edges: an edge is a pair of its terminus and a coset of the parahoric subgroup, and the inverse of its terminus basis change represents that coset; its dual edge starts there. {lean New.EdgeCoordinates}
- The hypotheses: `p` is not a unit of `O`; the degree is large; `f` is linear from `X → I → O` to a module `M`, and `Y` on `M` has `Y ∘ f = f ∘ A`, with `A` the edge Hecke operator; `m` is any natural number.
- Large degree, for the size `r` of the first block and the share `θ` of exceptional elementary divisors: `0 < r`, `2r ≤ k`, `0 < θ ≤ 1`, `n⁴ ≤ q`, and `(N k log q / θ)^5 P^(3r) ≤ n`. {lean New.FrobeniusCycle.IsLargeDegree}
- Colength: `N` has colength dividing `z` in `M` if every finite family in `M` is carried into `N` by a square matrix whose determinant divides `z`. {lean New.ColengthDvd}
- The conclusion: `Y` keeps the image `L` of `f`, and for some `l ≤ (3 c_div + θ m) |X| |I|` the colength of `Y L + p^m L` in `L` divides `p^l`, with `c_div` the divisor constant. {lean New.IsOntoUpToColength} {lean New.FrobeniusCycle.divisorConstant}
- An edge pairing (3.6.227): if `p` is not a unit and `n < q`, there are weights `b`, `b′` forming an edge pairing: for the action `ρ` of `GL_k(W)` on forms, `ρ(g)` and `ρ(gᵀ)` are adjoint, and `b b′ = p^(N c₀)` at each exponent, `c₀` the multinomial exponent. {lean New.FrobeniusCycle.exists_isEdgePairing} {lean New.FrobeniusCycle.IsEdgePairing}
- The degree is less than `q` (3.6.427): for a large degree, `1 < n` and `n⁴ ≤ q`, so `n < q`. {lean New.FrobeniusCycle.IsLargeDegree.degree_lt_q}
- Every pair occurs (3.6.448): every pair of a representative and a coset of the parahoric subgroup is the origin and the coset of the inverse transposed basis change of an edge. {lean New.EdgeCoordinates.surjective_origin_originBasisChange}
- The factored operator (3.6.441): for an edge pairing `b`, `b′`, read through the regrouping, the edge Hecke operator on vectors multiplied by `b` is the restriction to edges followed by the pairing with the functions restricted to the dual edges. {lean New.FrobeniusCycle.IsEdgePairing.edgeHeckeOperator_regroup}
- Its elementary divisors (3.6.447): when `p` is not a unit, the degree is large, every pair of an origin and a coset occurs exactly on both sides, each edge has an invertible transition matrix, and `b`, `b′` form an edge pairing, the image of the factored operator plus `p^m` times everything has colength dividing `p^l`, `l ≤ (3 c_div + θ m)` times the number of coordinates. {lean New.FrobeniusCycle.exists_colengthDvd_range_pairingMap_mul_edgeRestriction}
- Pushing forward (1.2.6): a colength bound of `U₀` in `U` is carried along a linear map `g` to `U₀′` in `U′` whenever `U′ ⊆ g(U) + U₀′` and `g(U₀) ⊆ U₀′`. {lean New.ColengthDvd.map}
- Regrouping (3.6.405): reading vectors on `(H × X) × exponents` as functions `X → I → O` is onto. {lean New.regroup_surjective} {lean New.regroup}

## Proof
1. `Y(f F) = f(A F)` for every `F` (used in step 4). As `p` is not a unit and `n < q`, there is an edge pairing `b`, `b′`. {lean lines 1175-1178}
2. Every pair of a point of `H × X` and a coset occurs among the edges, and also among the dual edges; there are exactly `|H × X|` times the number of cosets of them. {lean lines 1179-1189}
3. For the factored operator `A′`, the elementary-divisor lemma gives `l ≤ (3 c_div + θ m) |H × X| · #exponents` with the colength of `A′`'s image plus `p^m` dividing `p^l`. {lean lines 1190-1199}
4. Push along `π = f ∘ regroup`, whose image is `L`: `Y` keeps `L`, `|H| · #exponents = |I|`, and `π(A′ F) = Y(π(b F))` for vectors `F` on `(H × X) × exponents`, so the colength of `Y L + p^m L` in `L` divides `p^l`. {lean lines 1200-1214}

## About this proof
This is the theorem on elementary divisors: for `p` not a unit and a large degree, an operator `Y` with `Y ∘ f = f ∘ A` is onto the image `L` of `f` modulo `p^m`, up to a colength dividing `p^l` with `l ≤ (3 c_div + θ m) |X| |I|`. The proof changes coordinates. A pairing of forms with its weights `b` (which exists because `p` is not a unit and the degree is below `q`) turns the edge Hecke operator, on vectors multiplied by `b`, into the restriction to edges followed by a pairing with the dual edges. The elementary-divisor lemma (3.6.447), where the depth lies, bounds the colength of that factored operator; the proof pushes the bound along `f`. Its users are the scaled Hecke operator at a Frobenius cycle (3.4.156), whose reading is on main, and the length form of this theorem (3.6.450).

## Not opened
- The proofs of the elementary-divisor lemma (3.6.447), of the factored operator (3.6.441) and of the existence of the pairing (3.6.227).
- The definitions of the Frobenius cycle, the edge Hecke operator, the edge coordinates, the restriction to edges, the pairing map and the divisor constant, beyond the words above.
