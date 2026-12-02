## What this proof uses
- Standing assumptions: a valuation domain `O` of characteristic `0`; a Frobenius cycle `T` with `N` letters over a local ring `W` whose residue field has `q = P^N` elements, `P` a power of the prime `p = w²`; forms with `k` variables and degree `n` in each letter, an exponent choosing one such monomial for each letter; finite sets `V` of origins and `Ed` of edges. {lean New.FrobeniusCycle.IsLargeDegree.exists_basis_det_dvd} {lean New.Exponents}
- The hypotheses: `p` is not a unit of `O`; the degree is large for the block size `r` and the share `θ`: `0 < r`, `2r ≤ k`, `0 < θ ≤ 1`, `n⁴ ≤ q` and `(N k log q / θ)^5 P^(3r) ≤ n`. {lean New.FrobeniusCycle.IsLargeDegree}
- The edges: each edge `e` has an origin in `V` and a basis change `g_e` in `GL_k(W)`, and every pair of a point of `V` and a coset of the parahoric subgroup with blocks `r`, `k − r` is (the origin of `e`, `g_e⁻¹`) for some edge `e`. {lean New.FrobeniusCycle.IsLargeDegree.exists_basis_det_dvd}
- Restriction to edges (3.6.228): it sends a function `φ` on origins with values in forms over `O` to `e ↦` the depth scaling of the translate by `g_e` of `φ` at the origin of `e`; the depth scaling multiplies each coefficient by `w` to the depth of its exponent. {lean New.FrobeniusCycle.edgeRestriction}
- Origin functions (3.6.229): the functions `ψ` on edges with `w^m ψ` in the image of the restriction for some `m`. {lean New.FrobeniusCycle.originFunctions}
- Depth (3.6.13): the depth of an exponent is the total degree of its monomial in the deep variables, the last `k − r` variables at the even letters and the first `r` at the odd ones. {lean New.FrobeniusCycle.depth}
- Deep forms (3.6.18): over a field, the forms all of whose translates have only monomials of depth at least `δ`. {lean New.FrobeniusCycle.deepForms}
- The divisor constant (3.6.270): `c_div = N n (P^(−2r) + r² / (k P))`; it depends on `T` only through `P`, so it is unchanged when `T` is pushed along a ring map (3.6.271). {lean New.FrobeniusCycle.divisorConstant} {lean New.FrobeniusCycle.divisorConstant_map}
- The conclusion (3.6.443): there are matrices `Q`, from functions on origins to functions on edges, `R` and `Δ` with the origin functions the image of `Q`, `R Q = 1`, `Q Δ` the restriction to edges, and `det Δ` dividing `w^(|V| ⌊c_div · #exponents⌋)`. {lean New.FrobeniusCycle.IsLargeDegree.exists_basis_det_dvd}
- The residue field (3.6.435): if `p` is not a unit of `O`, the residue field of `O` has characteristic `p`, the prime of `T` pushed to it. {lean New.FrobeniusCycle.charP_residueField} {lean New.FrobeniusCycle.map}
- A factorization (3.6.235): if every pair of an origin and a coset occurs and all depths are at most `D`, there are `Q`, `R`, `Δ` with `R Q = 1`, `Q φ` an origin function for every `φ`, `Q Δ` the restriction, and `det Δ` dividing `w^(|V| s)`. {lean New.FrobeniusCycle.exists_originFunctions_factorization_det_dvd}
- In 3.6.235, `s` is the sum over `1 ≤ δ ≤ D` of the dimensions of the deep forms of depth `δ` over the residue field, for `T` pushed to it. {lean New.FrobeniusCycle.exists_originFunctions_factorization_det_dvd}
- Few deep forms (3.6.275): over a field of characteristic `p`, for `0 < 2r ≤ k` and every bound, the dimensions of the deep forms of depths `1` up to the bound add up to at most `c_div` times the number of exponents. {lean New.FrobeniusCycle.sum_finrank_deepForms_le}
- Origin functions are fixed (3.6.236): for `O` a domain of characteristic `0`, if `R Q = 1` and `Q Δ` is the restriction, then `Q R ψ = ψ` for every origin function `ψ`. {lean New.FrobeniusCycle.mulVec_mulVec_eq_self_of_mem_originFunctions}

## Proof
1. As `p` is not a unit, the residue field has characteristic `p`. {lean lines 898-898}
2. There are finitely many exponents, so their depths are at most some `D`. {lean lines 899-899}
3. The factorization gives `Q`, `R`, `Δ` with `R Q = 1`, `Q φ` an origin function for every `φ`, `Q Δ` the restriction, and `det Δ` dividing `w^(|V| s)`. {lean lines 900-903}
4. `s ≤ ⌊c_div · #exponents⌋`: few deep forms applies over the residue field, of characteristic `p` by step 1, with the bound `D`, as `0 < r` and `2r ≤ k`; `c_div` is the same for `T` pushed there, and the exponents number `#monomials^N`. {lean lines 904-910}
5. The origin functions are the image of `Q`: it lies in them by step 3, and each origin function `ψ` is `Q (R ψ)` because origin functions are fixed. {lean lines 911-913}
6. Since `s ≤ ⌊c_div · #exponents⌋`, `w^(|V| s)` divides `w^(|V| ⌊c_div · #exponents⌋)`, and so does `det Δ`. {lean lines 914-914}

## About this proof
The factorization (3.6.235) already gives a matrix `Q` with image in the origin functions, its left inverse `R` and the factor `Δ`, with `det Δ` dividing a power of `w` whose exponent is `|V|` times a sum of dimensions of deep forms. This proof does two things with it. It replaces the sum by a closed bound: the dimensions of the deep forms over the residue field add up to at most `c_div` times the number of exponents (3.6.275), which is where the large degree's `0 < r` and `2r ≤ k` are used. And it upgrades "the image of `Q` lies in the origin functions" to equality, using the left inverse. For example, with `N = 2`, `k = 2`, `n = 1`, `r = 1` and `P = 5`, `c_div = 2 · 1 · (1/25 + 1/10) = 0.28`; there are `2² = 4` exponents, so the power of `w` is `|V| ⌊1.12⌋ = |V|`; these numbers only check the formula, as the degree is not large. Its user is the colength bound 3.6.447.

## Not opened
- The proofs of the factorization, of few deep forms and of the fixed origin functions.
- The definitions of the Frobenius cycle, the parahoric cosets, the translates and the letter representation, beyond the words above.
