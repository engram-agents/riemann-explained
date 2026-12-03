## What this proof uses
- Standing assumptions: a Frobenius cycle `T` with `N ≥ 1` letters, alternately even and odd, from a local ring `W` to a field `K` of characteristic `p`, with `P` its power of `p`; forms in `k` variables in each letter, of degree `n` in each letter; naturals `r` with `0 < r` and `2r ≤ k`, and a bound `D`. {lean New.FrobeniusCycle.sum_finrank_deepForms_le} {lean New.FrobeniusCycle} {lean New.FrobeniusCycle.P}
- Exponents (3.6.1): an exponent `α` picks a monomial of degree `n` in `k` variables for each letter; `α(v)` is its entry at the variable `v = (b, s)`. With `μ` the number of such monomials, there are `μ^N` exponents. {lean New.Exponents} {lean New.Monomials} {lean New.exponentOf}
- Deep variables and depth (3.6.12, 3.6.13): counting `b` from `0`, the variable `(b, s)` is deep if the letter `s` is even and `r ≤ b`, or odd and `b < r`; the depth of `α` is the total degree of its monomial in the deep variables. {lean New.FrobeniusCycle.deepIndicator} {lean New.FrobeniusCycle.depth}
- Deep forms (3.6.18): the forms `F` such that, for every `g` in `GL_k(W)`, the translate of `F` by `g` has coefficient `0` at every exponent of depth below `δ`. {lean New.FrobeniusCycle.deepForms}
- The divisor constant (3.6.270): `c_div = N n (P^(−2r) + r² / (k P))`. {lean New.FrobeniusCycle.divisorConstant}
- A heavy exponent (3.6.269): give a deep variable `(b, s)` the price `ω = P^(−2r)` if `2r ≤ b` and `ω = 1/P` if `b < 2r`, and the others `ω = 0`. Over a field of characteristic `p`, a nonzero deep form of depth `δ` is nonzero at some `α` with `Σ_v α(v) ω(v) ≥ δ`. {lean New.FrobeniusCycle.exists_le_weight_of_mem_deepForms}
- Dimension by support (3.6.273): if every nonzero vector of a space of functions is nonzero at some point of a finite set `B`, the space has dimension at most `#B`. {lean New.finrank_le_card_of_forall_exists_ne_zero}
- The mean entry (3.6.272): by symmetry in the variables, for each variable `v` the sum of `α(v)` over all exponents `α` is `μ^N n / k`. {lean New.mul_sum_exponentOf}
- The total price (3.6.274): for `0 < 2r ≤ k`, the prices `ω(v)` of all the variables add up to at most `N (k / P^(2r) + r² / P)`. {lean New.FrobeniusCycle.sum_deepIndicator_div_le}
- The conclusion (3.6.275): over a field of characteristic `p`, for `0 < 2r ≤ k` and every `D`, the dimensions of the deep forms of depths `1 ≤ δ ≤ D` add up to at most `c_div μ^N`. {lean New.FrobeniusCycle.sum_finrank_deepForms_le}

## Proof
1. Give each variable `v` its price `ω(v)`, each exponent `α` the price `ω(α) = Σ_v α(v) ω(v)`, and write `μ^N` for the number of exponents. {lean lines 759-766}
2. For each `δ ≥ 1`, the deep forms of depth `δ` have dimension at most the number of exponents with `δ ≤ ω(α)`: by a heavy exponent, every nonzero one is nonzero at such a `α`, so dimension by support applies. {lean lines 767-772}
3. Each exponent `α` is counted for at most `ω(α)` of the depths `1 ≤ δ ≤ D`, as `ω(α) ≥ 0`. {lean lines 773-778}
4. The mean entry gives `Σ_α α(v) = μ^N n / k` for each variable `v`. {lean lines 779-781}
5. Summing step 2 over `δ` and exchanging the sums, step 3 bounds the total by `Σ_α ω(α) = (μ^N n / k) Σ_v ω(v)` by step 4; the total price bounds this by `(μ^N n / k) N (k / P^(2r) + r² / P) = c_div μ^N`. {lean lines 782-795}

## About this proof
This is the count behind the determinant exponent in 3.6.443: there, a determinant divides a power of the square root of `p` whose exponent is the number of origins times a sum of dimensions of deep forms, and this lemma bounds that sum by `c_div` times the number of exponents. The idea is to price the variables. A nonzero deep form of depth `δ` must use an exponent whose price is at least `δ` (3.6.269), so the space of depth `δ` is no larger than the set of such exponents. Summed over all depths, each exponent is counted at most as often as its price, so the sum is at most the total price of all exponents. By symmetry each variable has mean entry `n / k`, and deep variables are cheap: their price is `P^(−2r)` from index `2r` on, and `1/P` only on the first `2r` indices of each letter.

## Not opened
- The proofs of a heavy exponent (3.6.269), the mean entry (3.6.272) and the total price (3.6.274).
- The definitions of the Frobenius cycle, the action of `GL_k(W)` on forms and the monomials, beyond the words above.
