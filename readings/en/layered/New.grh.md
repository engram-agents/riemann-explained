## What this proof uses
- The statement proved: for every `N ≥ 1`, every Dirichlet character `χ` modulo `N` with complex values, and every complex `s` with `Re s > 1/2`: if `χ` is not the principal character or `s ≠ 1`, then `L(s, χ) ≠ 0`. Order: ∀ N ∀ χ ∀ s, then the two hypotheses. {lean DirichletLNonvanishingRightOfHalf}
- The remainder: for `q ≥ 1` and a prime `d`, `R_q(x) = Σ_{1 ≤ n ≤ x} λ(n) (1/n − 1/x) − log x / φ(q) − c_q` (`λ` and `c_q`: next lines). In the reader's words, `R_q(x)` is the error of the weighted sum over prime powers `n ≡ 1` modulo `q` (non-residues modulo `d` counted twice, powers of `d` once) from its expected size `log x / φ(q)`, less a constant. {lean New.primeRemainder}
- Through the remainder, the weight: `λ(n) = Λ(n) (1 − (n/d))` for `n ≡ 1` modulo `q` and `0` otherwise, with `Λ` the von Mangoldt function and `(n/d)` the Legendre symbol; `1 − (n/d)` is `0` on nonzero squares modulo `d`, `2` on non-squares and `1` on multiples of `d`. {lean New.lambdaKResidueClass}
- Through the remainder, its constant: `c_q = Re G_q(1)` (next line); when `d ≠ 2` and `d` does not divide `q`, the definition's own description makes `c_q` the constant for which `R_q(x) → 0` as `x → ∞`. {lean New.primeRemainder}
- Through its constant, `G_q`: `G_q(s) = (Σ_ψ (E'/E(s, ψ (·/d)) − E'/E(s, ψ)) − 1) / φ(q)`: the sum runs over the characters `ψ` modulo `q`, `E'/E` is the logarithmic derivative, `E(s, ψ)` is `L(s, ψ)` (times `s − 1` when `ψ` is principal) and `ψ (·/d)` is `ψ` twisted by the Legendre symbol, the `1` is subtracted once from the whole sum, and the result is divided by `φ(q)`. {lean New.logDerivMean} {lean New.entireL}
- Non-vanishing on `Re s ≥ 1` (Mathlib): for a Dirichlet character `χ` and every `s` with `Re s ≥ 1`: if `χ` is not principal or `s ≠ 1`, then `L(s, χ) ≠ 0`. {lean DirichletCharacter.LFunction_ne_zero_of_one_le_re}
- The one-sided bound: for every `q₀ ≥ 1` divisible by `18480`, every prime `d` with `d ≡ q₀/2 − 1` modulo `q₀`, and every `ε > 0`: `R_{q₀}(y) ≤ y^(−1/2 + ε)` for all large real `y`, with `R_{q₀}` the remainder built from this `d`. Order: ∀ q₀ ∀ d ∀ ε, then eventually in `y`. {lean New.eventually_primeRemainder_le_rpow}
- The one-sided criterion: for every `q₀ ≥ 1` divisible by `8`, every `d₀` with `d₀ ≡ 7` modulo `8` and prime to `q₀`, and every `β > 1/2`: if for EVERY prime `d ≡ d₀` modulo `q₀` the remainder built from `d` satisfies `R_{q₀}(x) ≤ x^(β − 1)` for all large `x`, then for every character `ψ` modulo `q₀` and every `ρ ≠ 1` with `Re ρ > β`, `L(ρ, ψ) ≠ 0`. {lean New.LFunction_ne_zero_of_primeRemainder_le}
- Its order: ∀ q₀ ∀ d₀ ∀ β, the hypothesis (∀ d, eventually in `x`), then ∀ ψ ∀ ρ. {lean New.LFunction_ne_zero_of_primeRemainder_le}
- Raising the level (Mathlib): for `M` dividing `N`, both at least `1`, a character `χ` modulo `M`, and `s` with `χ` not principal or `s ≠ 1`: the `L`-function of `χ` seen modulo `N` is `L(s, χ)` times the finite product `Π_{p | N} (1 − χ(p) p^(−s))` over the primes dividing `N`. {lean DirichletCharacter.LFunction_changeLevel}

## Proof
1. Take `N = q`, a character `χ` modulo `q` and `ρ` with `Re ρ > 1/2`, and with `χ` not principal or `ρ ≠ 1`. {lean lines 242-242}
2. If `ρ = 1`, then `χ` is not principal and `Re ρ = 1`, so `L(ρ, χ) ≠ 0` by the non-vanishing on `Re s ≥ 1`. {lean lines 244-245}
3. Otherwise choose `β` with `1/2 < β < Re ρ`. {lean lines 246-246}
4. Put `q₀ = 18480 q` and `d₀ = 9240 q − 1`, so that `q₀ = 2 (d₀ + 1)`. Then `d₀` is odd, so it is prime to `2` and to `d₀ + 1`, hence prime to `q₀`. {lean lines 247-254} {ai}
   Why this level and this class: the level must be a multiple of `q`, so that `χ` can be raised to it, and a multiple of `18480`, for the one-sided bound; the class must be the bound's class `q₀/2 − 1`. With `q₀ = 18480 q` that class is `9240 q − 1`, and it meets the criterion's conditions: `≡ 7` modulo `8` and prime to `q₀`. Why the bound needs `18480` is not opened here.
5. For every prime `d ≡ d₀` modulo `q₀`: since `d₀ = q₀/2 − 1`, the one-sided bound with `ε = β − 1/2 > 0` gives `R_{q₀}(x) ≤ x^(−1/2 + (β − 1/2)) = x^(β − 1)` for all large `x`. This is the hypothesis of the criterion. {lean lines 256-262}
6. The criterion, with this `q₀`, this `d₀`, this `β` and the bound of step 5, applied to `χ` seen as a character modulo `q₀` and to `ρ ≠ 1` with `Re ρ > β`, gives that the `L`-function of `χ` modulo `q₀` does not vanish at `ρ`. {lean lines 263-264}
   1. `q₀` is divisible by `8`, as `18480 = 8 · 2310`.
   2. `d₀ ≡ 7` modulo `8`, as `9240 q` is divisible by `8`.
7. By raising the level, that `L`-function is `L(ρ, χ)` times a finite product; a product that is not zero has no zero factor, so `L(ρ, χ) ≠ 0`. {lean lines 266-267}

## About this proof
The main theorem in half-plane form says that no Dirichlet `L`-function vanishes to the right of the critical line, except at `s = 1` for the principal one, where nothing is stated. Its proof is a reduction. A character modulo `q` is raised to the level `q₀ = 18480 q`, which changes its `L`-function only by finitely many factors `1 − χ(p) p^(−s)`. At that level, the one-sided criterion says that a zero right of `β` is ruled out once, for every prime `d` of one residue class `d₀` modulo `q₀`, a weighted sum over the prime powers `≡ 1` modulo `q₀` stays below `x^(β − 1)`. The one-sided bound supplies that for any exponent above `−1/2`, so for any `β > 1/2`. The level `18480 q` and the class `d₀ = 9240 q − 1` are chosen so that both results apply at once: `q₀` is a multiple of `18480` (the bound's condition), and `d₀ = q₀/2 − 1` (the bound's class) is `≡ 7` modulo `8` and prime to `q₀` (the criterion's conditions). The point `s = 1` is handled apart, by the classical non-vanishing on `Re s ≥ 1`. All the depth is in the one-sided bound, which this proof only applies.

## Not opened
- The proof of the one-sided bound (the main inequality and the prime number theorem at a larger cut-off).
- Why the bound asks for `18480 ∣ q₀`; this proof only meets that condition.
- The proofs of the two Mathlib results.
- How the constant `c_q` makes `R_q(x) → 0`.
