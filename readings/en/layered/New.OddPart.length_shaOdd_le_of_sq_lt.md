## What this proof uses
- Standing assumptions: a whole number `c ≥ 1`, a CM number field `E` inside the cyclotomic field `ℚ(μ_c)`, a prime `ℓ`, and whole numbers `j ≠ 0`, `n` and `y` with `c + j + 3 ≤ y` and `y² < ℓ`; `φ` is Euler's function and `Ω` a fixed algebraic closure of `ℚ`. {lean New.OddPart.length_shaOdd_le_of_sq_lt}
- The ring: `O` is a commutative ring, the integers of a finite extension of `ℚ_ℓ`, with enough roots of unity for the characters mod `c`; `v_O` is its valuation. {lean New.OddPart.length_shaOdd_le_of_sq_lt}
- Stickelberger bounds (`IsStickelbergerBound`): a whole number `X ≠ 0` with `X ≤ 2^(y^6)` is a Stickelberger bound for `c` and `j`: a divisibility at each prime and a congruence for the Stickelberger sums. {lean New.OddPart.IsStickelbergerBound}
- The module: `shaOdd(ℓ, E, O, j, n)` consists of the continuous cocycles `Gal(Ω/E) → O/ℓⁿ(−j)`, not taken modulo coboundaries, that are unramified off `ℓ`, vanish on the elements of the decomposition groups above `ℓ` with trivial cyclotomic character, and are odd under complex conjugation. {lean New.Selmer.shaOdd} {lean New.Selmer.shaLocalSet}
- The components (`component`): for a character `ψ` mod `c`, the component of `ψ` consists of the locally constant cocycles `Gal(Ω/ℚ) → O/ℓⁿ` for the inverse of `cyc^j ψ`, `cyc` the `ℓ`-adic cyclotomic character, with the conditions of the next line. {lean New.OddPart.component} {lean New.cyclotomicPowDirichlet}
- Their conditions (`component`): the cocycles vanish at a chosen complex conjugation `τ` and at the elements fixing `μ_c` that lie in an inertia group at a place prime to `ℓ` or in a decomposition group above `ℓ` with trivial cyclotomic character. {lean New.OddPart.component} {lean New.cmConj}
- Splitting by characters (`exists_character_components`): there are maps `σ` from the units mod `c` to `Gal(Ω/ℚ)` and `b` from pairs in `Gal(Ω/ℚ)` to `Gal(Ω/E)`, not depending on the cocycle, with the property of the next line. {lean New.exists_character_components}
- Its property (`exists_character_components`): for `z` in the module, `ψ` mod `c` and `g` in `Gal(Ω/ℚ)`, `z_ψ(g) = Σ_u (cyc^j ψ)(σ u) z(b(σ u, g))`, over the units `u` mod `c`, lies in the component of `ψ`, and `4 φ(c)` kills `z` once `z_ψ = 0` for every odd `ψ`, that is, with `(cyc^j ψ)(τ) = −1`. {lean New.exists_character_components}
- Annihilation (`nsmul_shaOdd_eq_zero_of_isStickelbergerBound`): for `E`, `ℓ`, `O` and `j ≠ 0` as above and a Stickelberger bound `X`, the number `4 φ(c) · 4 X²` kills every element of `shaOdd(ℓ, E, O, j, n)`. {lean New.OddPart.nsmul_shaOdd_eq_zero_of_isStickelbergerBound}
- Detecting points (`exists_detecting_points_component`): if `X ≠ 0` is a Stickelberger bound, `j ≠ 0`, `c + j + 3 < ℓ` and `ψ` is odd, there are `v_ℓ(X) + 1` elements `γ_ψ(i)` of `Gal(Ω/ℚ)`, `v_ℓ(X)` the exponent of `ℓ` in `X`, at which only the zero cocycle of the component of `ψ` vanishes. {lean New.OddPart.exists_detecting_points_component}
- Length from points (`length_shaOdd_le_addVal_pow`): if a whole number `m` kills `shaOdd(ℓ, E, O, j, n)` and only `0` in it vanishes at all of at most `k` points of `Gal(Ω/E)`, its length over `O` is at most `v_O(m^k)`. {lean New.OddPart.length_shaOdd_le_addVal_pow}
- Torsion of the values: `ℓⁿ` kills every element of `O/ℓⁿ`. {lean New.Selmer.nsmul_quot_eq_zero}
- The conclusion: the length over `O` of `shaOdd(ℓ, E, O, j, n)` is at most `v_O((4 φ(c) · 4 X²)^(y^20))`. {lean New.OddPart.length_shaOdd_le_of_sq_lt}

## Proof
1. As `c + j + 3 ≤ y ≤ y² < ℓ`, also `c + j + 3 < ℓ`. {lean lines 600-603}
2. Splitting by characters gives `σ` and `b`, and for each odd `ψ` detecting points give `γ_ψ(i)` for `i ≤ v_ℓ(X)`. {lean lines 604-609}
3. Apply length from points with `m = 4 φ(c) · 4 X²`, which kills the module by annihilation, and the points `b(σ u, γ_ψ(i))` for units `u` mod `c`, characters `ψ` mod `c` and `i ≤ v_ℓ(X)`. {lean lines 610-612}
4. As `φ(c) ≤ c ≤ y`, there are at most `y` units and, as `O` has enough roots of unity, `φ(c)` characters; and `v_ℓ(X) ≤ y^6 < y^18` as `X ≤ 2^(y^6) ≤ ℓ^(y^6)`, so there are at most `y^20` points. {lean lines 613-621}
5. Let `z` in the module vanish at all these points. For odd `ψ`, `z_ψ` is a sum of values of `z` at them, so it vanishes at every `γ_ψ(i)` and is zero by detecting points; hence `4 φ(c)` kills `z`. {lean lines 622-627}
6. Also `ℓⁿ` kills `z`, and `ℓⁿ` is prime to `4 φ(c) < ℓ`, so `z = 0`. {lean lines 628-632}

## About this proof
This is the large-prime case of the bound on the odd module `shaOdd`: for a twist `j ≠ 0`, a prime `ℓ > y²` with `y ≥ c + j + 3`, and a Stickelberger bound `X ≤ 2^(y^6)`, the length of `shaOdd(ℓ, E, O, j, n)` is at most `v_O((4 φ(c) · 4 X²)^(y^20))`. The annihilator `4 φ(c) · 4 X²` comes from the Stickelberger bound. The proof turns it into a length bound by finding at most `y^20` points of `Gal(Ω/E)` at which only the zero cocycle vanishes. The module splits into character components, and for each odd character the Kolyvagin–Rubin bound, from Kolyvagin's derivative cocycles for the Euler system of Gauss sums, gives `v_ℓ(X) + 1` detecting points; a cocycle vanishing at all the points has zero odd components, so `4 φ(c)` kills it, and as `ℓ` is prime to `4 φ(c)` it is zero. A bound of this kind is usually drawn from the main conjecture of Mazur and Wiles. Its user is `exists_length_shaOdd_le`.

## Not opened
- The proofs of the five results used: splitting by characters, annihilation, detecting points, length from points, and the torsion of the values.
- The definitions of the module, the local set, the components and their conditions, Stickelberger bounds and the rings `O`, beyond the words above.
