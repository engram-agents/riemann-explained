## What this proof uses
- Standing assumptions: a modulus `m ≥ 1`, a primitive Dirichlet character `ψ` mod `m`, a real `δ > 0` and a real `H`. {lean New.exists_card_zero_quadTwist_le}
- Twists: for a prime `d`, `quadTwist ψ d` is `ψ (·/d)`, the product of `ψ` and the Legendre symbol `(·/d)` as a character mod `m d`; its value at an integer `n` is `ψ(n) (n/d)`. {lean New.quadTwist} {lean New.quadTwist_apply}
- Twist zeros: `ψ` has a twist zero at `d` if `d` is a prime and the `L`-function of `ψ (·/d)` vanishes at some `s` with `β ≤ re s` and `|im s| ≤ H`, for the bound `β = 1/2 + 9δ` used here. {lean New.IsPrimeWithTwistZero}
- Theta series: for a parity `j ∈ {0, 1}` and coefficients `c`, `θ_c(u) = u^(1/2) Σ_{n ≥ 1} c(n) w(n u)` with `w(z) = z^j e^(−π z²)`; the measure of cancellation `J_j(c, T)` is the integral over `u > 1/T` of `(|θ_c(u)| + |θ_{μc}(u)|) / u`, `θ_{μc}` the series with coefficients `μ(n) c(n)` and `μ` the Möbius function. {lean New.thetaSeries} {lean New.gaussianTheta} {lean New.thetaTailIntegral}
- Three lines (`eventually_rpow_lt_thetaTailIntegral`): for `δ > 0`, `H` and a parity `j`, for all large `T`, every primitive `χ ≠ 1` mod some `q ≤ T²` with `χ(−1) = (−1)^j` whose `L`-function vanishes at some `s` with `1/2 + 9δ ≤ re s`, `|im s| ≤ H` has `J_j(χ, T) > T^(2δ)`. {lean New.eventually_rpow_lt_thetaTailIntegral}
- The mean bound (`sum_thetaTailIntegral_le`): for a parity `j` and `δ > 0`, some `C` has, for all `T > 0` and all `α` with every `|α(n)| ≤ 1`, `Σ_v J_j(n ↦ α(n) (−v/n°), T) ≤ C T^(2+δ)`, `v` over the whole numbers in `(0, T²]`, `n°` the odd part of `n` and `(−v/n°)` a Jacobi symbol. {lean New.sum_thetaTailIntegral_le}
- Primitive twists (`isPrimitive_quadTwist`): for `ψ` primitive mod `m` and an odd prime `d` prime to `m`, `ψ (·/d)` is primitive. {lean New.isPrimitive_quadTwist}
- Not principal (`quadTwist_ne_one`): for an odd prime `d` prime to `m`, `ψ (·/d)` is not the principal character. {lean New.quadTwist_ne_one}
- Reciprocity (`legendreSym_eq_jacobiSym_ordCompl`): for a prime `d ≡ 7` mod `8` and `n ≠ 0`, `(n/d) = (−d/n°)`. {lean New.legendreSym_eq_jacobiSym_ordCompl}
- Characters (Mathlib): every Dirichlet character is even or odd, so `ψ(−1) = ±1`, and `|ψ(n)| ≤ 1` for every `n`. {lean DirichletCharacter.even_or_odd} {lean DirichletCharacter.norm_le_one}
- The sign at `−1` (Mathlib): for a prime `d ≠ 2`, `(−1/d)` is `χ₄(d)`, which is `−1` when `d ≡ 3` mod `4`. {lean legendreSym.at_neg_one} {lean ZMod.χ₄_nat_three_mod_four}

## Proof
1. `ψ` is even or odd, so take the parity `j` with `ψ(−1) = −(−1)^j`; it will be the parity of every twist. {lean lines 684-686}
2. Take `C` from the mean bound for `j` and `δ`, and let `T > 0` be large enough for three lines. {lean lines 687-690}
3. Let `F(v) = J_j(n ↦ ψ(n) (−v/n°), T)`. For a counted `d` (`d ≡ 7` mod `8`, prime to `m`, `m d ≤ T²`, with a twist zero), `ψ (·/d)` has parity `j`, as `(−1/d) = −1` (`d ≡ 7` mod `8`). {lean lines 691-698}
4. Its coefficients at `n ≥ 1` are `ψ(n) (−d/n°)` by reciprocity, and it is primitive mod `m d ≤ T²` and not principal (`d` odd, prime to `m`), so three lines, applied to its zero, gives `T^(2δ) < F(d)`. {lean lines 699-703}
5. With `S` the set of counted `d`, it is enough that `#S · T^(2δ) ≤ C T^(2−δ) T^(2δ)`, as `T^(2δ) > 0`. Each `F(v)` is `≥ 0`, so `#S · T^(2δ) ≤ Σ_{d ∈ S} F(d) ≤ Σ_v F(v)`, `v` over the whole numbers in `(0, T²]`. {lean lines 704-716}
6. By the mean bound with `α = ψ`, as `|ψ(n)| ≤ 1`, this sum is at most `C T^(2+δ) = C T^(2−δ) T^(2δ)`. {lean lines 717-720}

## About this proof
This counts the twists with a zero in a box to the right of the critical line: for `ψ` primitive mod `m`, the primes `d ≡ 7` mod `8` prime to `m` with `m d ≤ T²` for which `L(s, ψ (·/d))` vanishes at some `s` with `1/2 + 9δ ≤ re s` and `|im s| ≤ H` number at most `C T^(2−δ)` for all large `T`, with `C` depending only on `ψ`, `δ` and `H`. Each such twist is primitive of modulus at most `T²` and of one parity `j`, so the three-lines estimate makes its measure of cancellation exceed `T^(2δ)`. By reciprocity these measures are terms of a family whose sum over `v ≤ T²` is `O(T^(2+δ))`, and comparing the two bounds gives the count. Its user is `zero_density_quadTwist`.

## Not opened
- The proofs of three lines, the mean bound, `isPrimitive_quadTwist`, `quadTwist_ne_one`, `quadTwist_apply`, reciprocity and the four Mathlib lemmas.
- The definitions of Dirichlet `L`-functions and their continuation, primitive characters, the Legendre and Jacobi symbols, the Möbius function and `χ₄`, beyond the words above.
