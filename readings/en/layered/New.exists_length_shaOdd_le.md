## What this proof uses
- Standing assumptions: a whole number `c ≥ 1`, a CM number field `E` inside the cyclotomic field `ℚ(μ_c)`, and a whole number `s`; `h_E` is the class number of `E`, `φ` is Euler's function and `Ω` a fixed algebraic closure of `ℚ`. {lean New.exists_length_shaOdd_le}
- The conclusion: there is a whole number `X ≠ 0` with `X ≤ 2^(4 (c + s + 3)^27) h_E` such that the bound of the next line holds for every prime `ℓ`, every ring `O` as on that line, every `j < s` and every `n`. {lean New.exists_length_shaOdd_le}
- Its bound: for `O` the integers of a finite extension of `ℚ_ℓ` with enough roots of unity for the characters mod `c`, the length over `O` of the module `shaOdd(ℓ, E, O, j, n)` is at most the valuation `v_O(X)`. {lean New.exists_length_shaOdd_le}
- The module: for `j ≠ 0`, the continuous cocycles `Gal(Ω/E) → O/ℓⁿ(−j)`, not taken modulo coboundaries, that are unramified off `ℓ`, vanish on the elements of the decomposition groups above `ℓ` with trivial cyclotomic character, and are odd; for `j = 0`, the continuous homomorphisms `Gal(Ω/E) → O/ℓⁿ` unramified everywhere. {lean New.Selmer.shaOdd} {lean New.Selmer.shaLocalSet}
- Stickelberger bounds: for `j ≠ 0` there is `X_j ≠ 0` with `X_j ≤ 2^((c + j + 3)^6)` that is a Stickelberger bound for `c` and `j`: a divisibility at each prime and a congruence for the Stickelberger sums. {lean New.OddPart.exists_isStickelbergerBound} {lean New.OddPart.IsStickelbergerBound}
- Annihilation: for `E` as above, a prime `ℓ`, `O` with enough roots of unity for the characters mod `c`, `j ≠ 0`, every `n` and a Stickelberger bound `X_j`, the number `4 φ(c) · 4 X_j²` kills every element of `shaOdd(ℓ, E, O, j, n)`. {lean New.OddPart.nsmul_shaOdd_eq_zero_of_isStickelbergerBound}
- The case `j = 0`: for a CM number field `E`, every prime `ℓ`, every such `O`, with no condition on roots of unity, and every `n`, the length of `shaOdd(ℓ, E, O, 0, n)` is at most `v_O(h_E)`. {lean New.length_shaOdd_zero_le_addVal_classNumber}
- Small primes: for `E` as above, if `c ≤ y`, `ℓ ≤ y²` and a whole number `m` kills `shaOdd(ℓ, E, O, j, n)`, its length is at most `v_O(m^(y^20))`. {lean New.OddPart.length_shaOdd_le_of_le_sq}
- Large primes: for `E` as above, `O` with enough roots of unity, `j ≠ 0`, `c + j + 3 ≤ y`, `y² < ℓ` and a Stickelberger bound `0 < X_j ≤ 2^(y^6)`, the length of `shaOdd(ℓ, E, O, j, n)` is at most `v_O((4 φ(c) · 4 X_j²)^(y^20))`. {lean New.OddPart.length_shaOdd_le_of_sq_lt}
- The size: for `y = c + s + 3` and `X_j ≤ 2^((c + j + 3)^6)` when `j ≠ 0`, the product over `0 < j < s` of `4 φ(c) · 4 X_j²`, raised to the power `y^20`, is at most `2^(4 y^27)`. {lean prod_Ioo_pow_le_two_pow_of_le_two_pow}

## Proof
1. For each `j ≠ 0` choose a Stickelberger bound `X_j ≠ 0` with `X_j ≤ 2^((c + j + 3)^6)`. {lean lines 655-658}
2. Put `y = c + s + 3` and `Y_j = 4 φ(c) · 4 X_j²`, and take `X = (∏_{0<j<s} Y_j)^(y^20) · h_E`; it is nonzero, and at most `2^(4 y^27) h_E` by the size. {lean lines 659-664}
3. Fix `ℓ`, `O` with enough roots of unity, `j < s` and `n`. If `j = 0`, the length is at most `v_O(h_E)` (the case `j = 0`), which is at most `v_O(X)` as `h_E` divides `X`. {lean lines 665-667}
4. Otherwise `0 < j < s`, so `Y_j^(y^20)` divides `X`, and it suffices to bound the length by `v_O(Y_j^(y^20))`; also `c + j + 3 ≤ y`. {lean lines 668-673}
5. If `ℓ ≤ y²`, small primes with `m = Y_j` (and `c ≤ y`) gives the bound, as `Y_j` kills the module by annihilation. {lean lines 674-676}
6. If `ℓ > y²`, then `X_j ≤ 2^(y^6)` as `c + j + 3 ≤ y`, and large primes gives the bound. {lean lines 677-679}

## About this proof
This gives one integer `X` of explicit size, at most `2^(4 (c + s + 3)^27)` times the class number, whose valuation bounds the length of the module `shaOdd` at every prime `ℓ`, for `O` with enough roots of unity, and every twist `j < s`. The arithmetic is elsewhere: the Stickelberger bounds are built from twisted Bernoulli sums, which Voronoi's congruence links to the Stickelberger sums; they kill the odd character components of a cocycle, an analogue of Stickelberger's theorem; and points on which a cocycle vanishes only if it is zero turn an annihilator into a length bound, from ray classes for small primes and from Kolyvagin's derivative cocycles for large primes. This proof only takes the product of the annihilators over the twists, multiplies by the class number for `j = 0`, and checks the size. For large `ℓ` a bound of this kind follows from the Iwasawa main conjecture of Mazur and Wiles; here only the upper bound at finite level is proved. Its user fixes this integer as the bound for the odd classes (7.3.347).

## Not opened
- The proofs of the Stickelberger bounds, of annihilation, of the case `j = 0`, of small primes, of large primes and of the size.
- The definitions of the module, the local set, Stickelberger bounds and the rings `O`, beyond the words above.
