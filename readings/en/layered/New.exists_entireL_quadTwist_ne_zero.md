## What this proof uses
- Standing assumptions: a modulus `N ≥ 1`, real numbers `β > 1/2` and `H`, and an invertible class `a` mod `N` such that every prime `d ≡ a` mod `N` has `d ≡ 7` mod `8` and is prime to `N`. {lean New.exists_entireL_quadTwist_ne_zero}
- Twists: for a Dirichlet character `ξ` mod `N` and a prime `d`, `quadTwist ξ d` is `ξ (·/d)`, the product of `ξ` and the Legendre symbol `(·/d)` as a character mod `N d`. {lean New.quadTwist}
- Entire `L`-functions: `entireL χ` is `L(s, χ)` when `χ` is not principal, and the continuation of `(s − 1) L(s, χ)` when it is. {lean New.entireL}
- Not principal (`quadTwist_ne_one`): for an odd prime `d` prime to `N`, `ξ (·/d)` is not the principal character. {lean New.quadTwist_ne_one}
- Bad primes: a prime `d ≡ a` mod `N` is bad (for `β`, `H`) if some `L(s, ξ (·/d))`, `ξ` mod `N`, vanishes at some `s` with `β ≤ re s` and `|im s| ≤ H`. {lean New.IsBadPrime}
- Bad primes are rare (`zero_density_quadTwist`): for `δ > 0`, any `H`, and `a` whose primes are all `≡ 7` mod `8` and prime to `N`, the number of bad primes `d ≤ X` for `β = 1/2 + 9δ` is `O(X^(1 − δ/2))` as `X → ∞`. {lean New.zero_density_quadTwist}
- Summability from partial sums (Mathlib, `LSeriesSummable_of_sum_norm_bigO`): if `Σ_{k=1}^{n} |f(k)| = O(n^r)` with `r ≥ 0`, the `L`-series of `f` converges absolutely at every `s` with `r < re s`. {lean LSeriesSummable_of_sum_norm_bigO}
- A log factor (Mathlib, `LSeriesSummable_logMul_of_lt_re`): if the abscissa of absolute convergence of `f` is below `re s`, the `L`-series of `n ↦ log n · f(n)` converges absolutely at `s`. {lean LSeriesSummable_logMul_of_lt_re}
- Dirichlet (Mathlib, `not_summable_residueClass_prime_div`): with `Λ` the von Mangoldt function (`Λ(p) = log p` at a prime), for `a` invertible mod `N`, the series `Σ Λ(p)/p` over the primes `p ≡ a` mod `N` diverges. {lean ArithmeticFunction.vonMangoldt.not_summable_residueClass_prime_div}
- The conclusion: some prime `d ≡ a` mod `N` has `entireL (ξ (·/d)) s ≠ 0` for every `ξ` mod `N` and every `s` with `β ≤ re s` and `|im s| ≤ H`. {lean New.exists_entireL_quadTwist_ne_zero}

## Proof
1. Work classically. {lean lines 801-801}
2. It is enough to treat `β < 1`: for `β ≥ 1`, the result for `β = 3/4` covers the smaller box. Write `β = 1/2 + 9δ` with `δ > 0`. {lean lines 802-807}
3. Suppose no prime works; then every prime of the class is bad, as each twist is not principal and `entireL` is its `L`. {lean lines 808-816}
4. Let `u` be `1` at the primes `p ≡ a` and `0` elsewhere. The bad primes bound its partial sums by `O(X^(1 − δ/2))`, and `0 ≤ 1 − δ/2` as `δ < 1/18` (this is what `β < 1` buys), so `Σ u(n) n^(−s)` converges at `s = 1 − δ/4`, and with `log n` at `s = 1`. {lean lines 817-830}
5. Its terms at `1` are `log p / p = Λ(p)/p` over the primes `p ≡ a`, so `Σ Λ(p)/p` over the class converges, against Dirichlet's divergence. {lean lines 831-835}

## About this proof
This chooses the auxiliary prime: some prime `d` of the class `a` for which no twist `L(s, ξ (·/d))`, `ξ` mod `N`, vanishes in the box `β ≤ re s`, `|im s| ≤ H`. If every prime of the class were bad, the bound on bad primes would leave `O(X^(1 − δ/2))` primes of the class up to `X`, and `Σ log p / p` over the class would converge. Dirichlet's divergence of that series rules this out, so the prime number theorem for progressions is not needed. Its user is 1.1.25 (`LFunction_ne_zero_of_primeRemainder_le`).

## Not opened
- The proofs of `zero_density_quadTwist`, `quadTwist_ne_one` and the three Mathlib lemmas.
- The definitions of Dirichlet `L`-functions and their continuation, the Legendre symbol, `Λ` and the abscissa of absolute convergence, beyond the words above.
