## What this proof uses
- Standing assumptions: a modulus `N ≥ 1`, a real `δ > 0`, a real `H`, and a class `a` mod `N` such that every prime `d ≡ a` mod `N` has `d ≡ 7` mod `8` and is prime to `N`; `β = 1/2 + 9δ`. {lean New.zero_density_quadTwist}
- Twists: for a Dirichlet character `ξ` mod `N` and a prime `d`, `quadTwist ξ d` is `ξ (·/d)`, the product of `ξ` and the Legendre symbol `(·/d)` as a character mod `N d`. {lean New.quadTwist}
- Twist zeros: `ψ` mod `m` has a twist zero at `d` if `d` is a prime and the `L`-function of `ψ (·/d)` vanishes at some `s` with `β ≤ re s` and `|im s| ≤ H` (`β` and `H` as above). {lean New.IsPrimeWithTwistZero}
- Bad primes: `d` is bad if `d ≡ a` mod `N` and some `ξ` mod `N` has a twist zero at `d`. {lean New.IsBadPrime}
- Primitive characters (`exists_isPrimitive_changeLevel_eq`): every character `ξ` mod `N` is induced by a primitive character mod some divisor `m ≥ 1` of `N`; there are finitely many characters mod `N`. {lean New.exists_isPrimitive_changeLevel_eq}
- Counting twist zeros (`exists_card_zero_quadTwist_le`): for `ψ` primitive mod `m ≥ 1` (and the `δ > 0`, `H` above), some `C`, depending on `ψ`, `δ`, `H`, has, for all large `T`, at most `C T^(2−δ)` numbers `d` in `(0, T²]` with `d ≡ 7` mod `8`, `d` prime to `m`, `m d ≤ T²` and a twist zero of `ψ` at `d`. {lean New.exists_card_zero_quadTwist_le}
- Change of level (Mathlib, `LFunction_changeLevel`): if `χ` is a character mod `m` with `m ∣ n`, and `χ ≠ 1` or `s ≠ 1`, the `L`-function of `χ` read mod `n` is `L(s, χ)` times the product of `1 − χ(p) p^(−s)` over the primes `p` dividing `n`; change of level respects products, and raising the level twice is raising it once. {lean DirichletCharacter.LFunction_changeLevel} {lean DirichletCharacter.changeLevel_trans}
- Not principal (`quadTwist_ne_one`): for a character `ψ` mod `m` and an odd prime `d` prime to `m`, `ψ (·/d)` is not the principal character. {lean New.quadTwist_ne_one}
- Euler factors (`prod_euler_factor_ne_zero`): for a character `χ` and a complex `s` with `re s ≠ 0`, the product of the factors `1 − χ(p) p^(−s)` over the primes `p` dividing a number does not vanish. {lean New.prod_euler_factor_ne_zero}

## Proof
1. For each character `ξ` mod `N`, choose a primitive `ψ_ξ` mod a divisor `m_ξ` of `N` that induces it. {lean lines 736-742}
2. Let `S_ξ(T)` be the set of `d` in `(0, T²]` with `d ≡ 7` mod `8`, `d` prime to `m_ξ`, `m_ξ d ≤ T²` and a twist zero of `ψ_ξ` at `d`. Counting twist zeros gives `C_ξ` with `#S_ξ(T) ≤ C_ξ T^(2−δ)` for all large `T`. {lean lines 743-749}
3. For a natural number `X`, put `T = √(N X)`, which tends to infinity with `X`; for large `X` all these finitely many bounds hold at `T`, and `T^(2−δ) = N^(1−δ/2) X^(1−δ/2)`. {lean lines 750-759}
4. It is enough that every bad `d ≤ X` lies in some `S_ξ(T)`: then the number of bad `d ≤ X` is at most `Σ_ξ C_ξ T^(2−δ) = (Σ_ξ C_ξ) N^(1−δ/2) X^(1−δ/2)`. {lean lines 760-764}
5. Let `d ≤ X` be bad, with `ξ` and `s` as in a twist zero. Then `d` is a prime of the class `a`, so `d ≡ 7` mod `8` and `d` is prime to `N`, hence to `m_ξ`, and `m_ξ d ≤ N X` as `m_ξ ∣ N`. {lean lines 765-772}
6. As change of level composes and respects products, `ξ (·/d)` is `ψ_ξ (·/d)` read mod `N d`; the latter is not principal (`d` odd, prime to `m_ξ`), so `L(s, ξ (·/d))` is `L(s, ψ_ξ (·/d))` times Euler factors that do not vanish as `re s ≥ β > 0`. Hence `L(s, ψ_ξ (·/d)) = 0`. {lean lines 773-781}
7. As `N X = T²`, also `d ≤ m_ξ d ≤ T²`, so `d` lies in `S_ξ(T)`. {lean lines 782-787}

## About this proof
This is the zero-density bound behind the choice of an auxiliary prime: among the primes `d ≤ X` of the class `a`, those for which some twist `L(s, ξ (·/d))`, `ξ` mod `N`, has a zero with `β ≤ re s` and `|im s| ≤ H` number `O(X^(1−δ/2))`. Each `ξ` is replaced by a primitive character that induces it; this changes the twist's `L`-function only by Euler factors, which do not vanish where `re s ≠ 0`. The count of twist zeros for a primitive character, taken at `T = √(N X)`, bounds the bad primes coming from each `ξ`, and there are finitely many `ξ` mod `N`. Its user is `exists_entireL_quadTwist_ne_zero`.

## Not opened
- The proofs of `exists_card_zero_quadTwist_le`, `exists_isPrimitive_changeLevel_eq`, `quadTwist_ne_one`, `prod_euler_factor_ne_zero` and the Mathlib lemmas `LFunction_changeLevel` and `changeLevel_trans`.
- The definitions of Dirichlet `L`-functions and their continuation, change of level, primitive characters and the Legendre symbol, beyond the words above.
