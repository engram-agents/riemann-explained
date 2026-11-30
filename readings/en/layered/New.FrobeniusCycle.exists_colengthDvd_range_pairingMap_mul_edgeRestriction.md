## What this proof uses
- Standing assumptions: a valuation domain `O` of characteristic `0`; a Frobenius cycle `T` with `N` letters over a local ring `W`, prime `p = w²` and residue field of `q = P^N` elements; forms with `k` variables and degree `n` in each letter, their monomials indexed by exponents; finite sets `V` of origins and `Ed` of edges, and `H` indexing a basis of `O^H`.
- The hypotheses: `p` is not a unit; the degree is large for the block size `r` and the share `θ`; `b`, `b′` form an edge pairing; each pair in `H × Ed` has an origin and a dual origin in `V`, every pair of a point of `V` and a parahoric coset occurs on both sides, and `|H × Ed|` is `|V|` times the parahoric index. {lean New.FrobeniusCycle.IsLargeDegree} {lean New.FrobeniusCycle.IsEdgePairing}
- Also: `u` gives each edge an invertible matrix on `O^H`, and `m` is any natural number.
- The conclusion: for `A′` the restriction to edges followed by the pairing with the functions restricted to the dual edges, the image of `A′` plus `p^m` times everything has colength dividing `p^l` for some `l ≤ (3 c_div + θ m) |V| · #exponents`, `c_div` the divisor constant. {lean New.ColengthDvd} {lean New.FrobeniusCycle.divisorConstant}
- Colength (1.2.1): `U₀` has colength dividing `z` in `U` if every finite family in `U` is carried into `U₀` by a square matrix whose determinant divides `z`. {lean New.ColengthDvd}
- Restriction to edges (3.6.228): the value at an edge of the restriction of an integral function on origins is the normalized coefficients of the translate, by the edge's basis change, of the value at its origin. {lean New.FrobeniusCycle.edgeRestriction}
- The pairing map (3.6.409): it pairs a function on edges with the columns of a matrix of functions on the dual edges, by `u e` on `O^H` at the edge `e` and by `(h, h′) ↦ h′ · (b h)` on forms. {lean New.pairingMap}
- The edge condition (3.6.436, 3.6.432): for `p` not a unit, a large degree and an edge pairing, there are a module `C`, an averaging matrix and a space `S` over the residue field meeting the edge conditions modulo `w^(5 N c₀)`, `c₀` the multinomial exponent. {lean New.FrobeniusCycle.exists_isEdgeCondition} {lean New.FrobeniusCycle.IsEdgeCondition}
- A basis of the origin functions (3.6.443, 3.6.229): if every pair of an origin and a coset occurs, the functions on edges that depend only on the origin are the image of a matrix with a left inverse, and the restriction to edges is it times a `Δ` with `det Δ` dividing `w^(|V| ⌊c_div · #exponents⌋)`. {lean New.FrobeniusCycle.IsLargeDegree.exists_basis_det_dvd} {lean New.FrobeniusCycle.originFunctions}
- The rank (3.6.420): for a large degree, `k ≥ 2`. {lean New.FrobeniusCycle.IsLargeDegree.two_le_rank}
- Values in the halfway lattices (3.6.233): if every pair of an origin and a coset occurs, each value at an edge of a function in the origin functions lies in the halfway lattices of all edges. {lean New.FrobeniusCycle.apply_mem_allEdgesForms}
- Few further generators (3.6.446): for `k ≥ 2`, an edge condition, an edge pairing and two such bases with values in the halfway lattices, `p^(2 N c₀)` times everything lies in the span of the image of their pairing and of at most `θ |V| · #exponents` further vectors. {lean New.FrobeniusCycle.IsEdgeCondition.exists_finset_smul_top_le_range_sup_span}
- Colengths along a product (3.6.402): if `y` times everything lies in the span of the image of `A` and a finite set `s`, then the image of `Δ′ A Δ` plus `z` times everything has colength dividing `det Δ′ · y^(#E) · det Δ · z^(#s)`, `#E` the dimension. {lean New.colengthDvd_mul_mul_of_smul_top_le}
- The multinomial bound (3.6.430): for a large degree, `N c₀ ≤ c_div`. {lean New.FrobeniusCycle.IsLargeDegree.mul_multinomialExponent_le_divisorConstant}

## Proof
1. Take the edge condition (3.6.436). {lean lines 1095-1097}
2. Take bases of the origin functions on the edges and on the dual edges, with factors `Δ`, `Δ′` (3.6.443); as `p = w²`, `det Δ′ᵀ · det Δ` divides `p^(|V| ⌊c_div · #exponents⌋)`. {lean lines 1101-1112}
3. Few further generators (3.6.446) apply, as `k ≥ 2` (3.6.420) and the values of both bases lie in the halfway lattices because every pair occurs (3.6.233); they give a set `s` of at most `θ |V| · #exponents` vectors, and `2 N c₀ ≤ 2 c_div` (3.6.430). {lean lines 1113-1118}
4. Take `l = |V| ⌊c_div · #exponents⌋ + 2 N c₀ · |V| · #exponents + m · #s`; by steps 2 and 3 it is at most `(3 c_div + θ m) |V| · #exponents`. {lean lines 1119-1127}
5. `A′ = Δ′ᵀ · (pairing of the two bases) · Δ`, so by colengths along a product the colength divides `det Δ′ᵀ · p^(2 N c₀ · |V| · #exponents) · det Δ · p^(m · #s)`, which divides `p^l`. {lean lines 1128-1141}

## About this proof
This is the estimate behind the theorem on elementary divisors: restricting a function on origins to the edges and pairing it with the restrictions to the dual edges is onto modulo `p^m` up to a colength `p^l`, with `l ≤ 3 c_div + θ m` per coordinate. The operator factors through bases of the origin functions at both ends. The two changes of basis cost `c_div` per coordinate together, the pairing of the bases is onto up to `p^(2 N c₀) ≤ p^(2 c_div)` per coordinate, and the few exceptional directions, a share `θ` of the coordinates, cost `p^m` each. Its user is the theorem on elementary divisors (3.6.449).

## Not opened
- The proofs of the edge condition (3.6.436), the basis of the origin functions (3.6.443), the few further generators (3.6.446), the values in the halfway lattices (3.6.233) and the colengths along a product (3.6.402).
- The definitions of the Frobenius cycle, the parahoric subgroup, the halfway lattices, the normalized coefficients, the divisor constant and the multinomial exponent, beyond the words above.
