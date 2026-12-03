## What this proof uses
- Standing assumptions: a Frobenius cycle `T` with `N ≥ 1` letters, alternately even and odd, from a local ring `W` whose residue field has `q = P^N` elements to a field `K` of characteristic `p`, with ring maps `ι_s : W → K` for the letters `s` and `P` its power of `p`; forms in `k` variables per letter, of degree `n` in each letter; naturals `r` and `δ` with `2r ≤ k`. {lean New.FrobeniusCycle.exists_le_weight_of_mem_deepForms} {lean New.FrobeniusCycle} {lean New.FrobeniusCycle.P}
- Exponents (3.6.1): an exponent `α` picks a monomial of degree `n` in `k` variables for each letter; `α(v)` is its entry at the variable `v = (b, s)`, counting `b` from `0`. {lean New.Exponents} {lean New.exponentOf} {lean New.polyOfCoeffs}
- Deep forms (3.6.12, 3.6.18): `v = (b, s)` is deep if the letter `s` is even and `r ≤ b`, or odd and `b < r`; a deep form of depth `δ` is a form all of whose translates by `GL_k(W)` have only monomials of total degree at least `δ` in the deep variables. {lean New.FrobeniusCycle.deepIndicator} {lean New.FrobeniusCycle.deepForms}
- Deep or not (3.6.241): the indicator of the deep variables takes only the values `0` and `1`. {lean New.FrobeniusCycle.deepIndicator_eq_zero_or_eq_one}
- Finite residue field (3.6.23): the residue field of `W` is finite. {lean New.FrobeniusCycle.finite_residueField}
- Degrees (3.6.245): `v = (b, s)` has the degree `ν(v) = P^(2r)` if it is deep and `2r ≤ b`, `P` if it is deep and `b < 2r`, and `1` otherwise. {lean New.FrobeniusCycle.deepOrder}
- Few degrees (3.6.246): for `k = 2r + m`, the product of the `ν(v)` over all variables is at most `q^(r(m+1))`. {lean New.FrobeniusCycle.prod_deepOrder_le}
- The points (3.6.261): for `k = 2r + m`, residues `y` of `W` at the positions `(i, l)` with `i < r` and `l ≤ m` give a point `z_y` over a field `L`; at `(b, s)` it is a linear form in the entries of `ι_s(A_y)` whose coefficients are variables up to sign, or `0`, read in `L`. `A_y` puts lifts of `y` in row `i` and column `i + r` (if `l = 0`) or `k − l`. {lean New.FrobeniusCycle.entryFormValue}
- Distinct points (3.6.267): for an injective embedding `η` of the polynomials over `K` into a field `L` of characteristic `p`, different families `y` give different points `z_y`. {lean New.FrobeniusCycle.entryFormValue_injective}
- Powers at low cost (3.6.266): for such `η` and `L`, let the variable `u` cost `1/ν(u)`; for each `v` there is a polynomial over `L`, the same for every `y`, whose monomials all cost less than `1` and whose value at each `z_y` is `z_y(v)^ν(v)`. {lean New.FrobeniusCycle.exists_eval_entryFormValue_eq_pow_deepOrder}
- Keeping the deep variables (3.6.249, 3.6.251, 3.6.252): the map `S` keeps the deep variables and reads constants and the other variables in `L` through `η`; for injective `η` and `F ≠ 0` it sends the form of `F` to some `f ≠ 0`, and each monomial of `f` is the deep part of an exponent `α` with `F(α) ≠ 0`. {lean New.FrobeniusCycle.specializeShallow} {lean New.FrobeniusCycle.specializeShallow_polyOfCoeffs_ne_zero} {lean New.FrobeniusCycle.exists_eq_of_mem_support_specializeShallow}
- Vanishing at the points (3.6.268): if `F` is a deep form of depth `δ`, the polynomial `f` vanishes to order `δ` at every point `z_y`. {lean New.FrobeniusCycle.specializeShallow_polyOfCoeffs_mem_vanishingIdeal_pow}
- Nullstellensatz with multiplicity: let `u` cost `1/ν(u)` with `ν(u) > 0`, and take at least `∏ ν(u)` distinct points at which each `X_u^ν(u)` equals a polynomial whose monomials cost less than `1`. Then every `f ≠ 0` vanishing to order `δ` at all of them has a monomial of cost at least `δ`. {lean New.exists_le_weight_of_mem_vanishingIdeal_pow}
- The conclusion (3.6.269): over `K` of characteristic `p`, with `2r ≤ k`, a nonzero deep form `F` of depth `δ` has an exponent `α` with `F(α) ≠ 0` and `Σ_v α(v) ω(v) ≥ δ`, where the deep `(b, s)` has the price `ω = P^(−2r)` if `2r ≤ b` and `1/P` if `b < 2r`, and the others `ω = 0`. {lean New.FrobeniusCycle.exists_le_weight_of_mem_deepForms}

## Proof
1. Write `k = 2r + m`; the residue field of `W` is finite. Let `L` be the field of fractions of the polynomials over `K` in all the variables, of characteristic `p`, with its injective embedding `η`. {lean lines 623-628}
2. Let each variable `v` have the degree `ν(v)` and the cost `1/ν(v)`, and take the points `z_y`, one for each family `y` of `r(m+1)` residues. {lean lines 629-633}
3. Powers at low cost give, for each `v`, a polynomial `g_v` whose monomials cost less than `1` and whose value at every point `z_y` is `z_y(v)^ν(v)`. {lean lines 634-637}
4. There are `q^(r(m+1))` families `y`, so by few degrees the product of the degrees `ν(v)` is at most that number. {lean lines 638-640}
5. Keeping the deep variables sends the form of `F` to a polynomial `f ≠ 0` over `L`, which vanishes to order `δ` at every point `z_y`. {lean lines 641-645}
6. The points are distinct, so the Nullstellensatz with multiplicity gives a monomial `γ` of `f` whose cost is at least `δ`. {lean lines 646-648}
7. The monomial `γ` is the deep part of an exponent `α` with `F(α) ≠ 0`. {lean lines 649-651}
8. For a deep `v` the term `γ(v)/ν(v)` is `α(v) ω(v)`, and for the others both are `0`. So the cost of `γ` is `Σ_v α(v) ω(v)`, which is at least `δ`. {lean lines 652-659}

## About this proof
This is the heavy exponent used by 3.6.275 to count deep forms. A deep form of depth `δ` keeps no monomial of depth below `δ` under any change of variables by `GL_k(W)`, so after the non-deep variables are read as constants, it vanishes to order `δ` at many points: one for each choice of residues at `r(m+1)` positions in the first `r` rows: `(i, i + r)` and the last `m` columns. A polynomial vanishing to high order at many points must have a costly monomial, by the Nullstellensatz with multiplicity, provided the degrees `ν(v)` multiply to at most the number of points and each power `z(v)^ν(v)` is cheap on the points. Here the cost of a variable is `1/ν(v)`, which is exactly the price `ω(v)` of a deep variable.

## Not opened
- The proofs of powers at low cost (3.6.266), distinct points (3.6.267), vanishing at the points (3.6.268) and the Nullstellensatz with multiplicity.
- The action of `GL_k(W)` on forms, and the exact linear forms that give the coordinates of the points, beyond the words above.
