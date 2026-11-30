## What this proof uses
- Standing assumptions: parameters `P`, with modulus `q₀` and prime `d`, and admissible data `D` for them: integer scales `x`, `x₁`, `b`, the number `m` of lifts, and `a = x b`. `R_q` is the remainder built from `d`, `R = R_{q₀}` and `R₁` the remainder for `q = 1`.
- The places: the infinite places of the field of the data, `K(ζ)` with `K = ℚ(√−d)` and `ζ` a root of unity of order `q₁`, are identified with the group `(ℤ/q₁)ˣ`, and `f` is their number; `Φ_a` are those `≡ 1` modulo `q₀` (the `a`-places) and `Φ_b` chosen ones `≡ −1` modulo `q₀` (the `b`-places, where the weight is `b`). {lean New.Data.Φ} {lean New.Data.aPlaces}
- The remainder: for `q ≥ 1` and a prime `d`, `R_q(x) = Σ_{1 ≤ n ≤ x} λ(n) (1/n − 1/x) − log x / φ(q) − c_q` (`λ` and `c_q`: next lines). In the reader's words, `R_q(x)` is the error of the weighted sum over prime powers `n ≡ 1` modulo `q` (non-residues modulo `d` counted twice, powers of `d` once) from its expected size `log x / φ(q)`, less a constant. {lean New.primeRemainder}
- Through the remainder, the weight: `λ(n) = Λ(n) (1 − (n/d))` for `n ≡ 1` modulo `q` and `0` otherwise, with `Λ` the von Mangoldt function and `(n/d)` the Legendre symbol; `1 − (n/d)` is `0` on nonzero squares modulo `d`, `2` on non-squares and `1` on multiples of `d`. {lean New.lambdaKResidueClass}
- Through the remainder, its constant: `c_q = Re G_q(1)` (next line); when `d ≠ 2` and `d` does not divide `q`, the definition's own description makes `c_q` the constant for which `R_q(x) → 0` as `x → ∞`. {lean New.primeRemainder}
- Through its constant, `G_q`: `G_q(s) = (Σ_ψ (E'/E(s, ψ (·/d)) − E'/E(s, ψ)) − 1) / φ(q)`: the sum runs over the characters `ψ` modulo `q`, `E'/E` is the logarithmic derivative, `E(s, ψ)` is `L(s, ψ)` (times `s − 1` when `ψ` is principal) and `ψ (·/d)` is `ψ` twisted by the Legendre symbol, the `1` is subtracted once from the whole sum, and the result is divided by `φ(q)`. {lean New.logDerivMean} {lean New.entireL}
- The total remainder: `rem` is the sum over the `a`-places `τ` of the prime sum `s(a, τ)` less its main term `s_main`. {lean New.Data.totalRemainder}
- The main inequality: for admissible data, `m · rem ≤ f a log⁵ b`. {lean New.star_inequality}
- The total remainder through the remainder: `rem = a (#Φ_b (R(x) − R(x₁)) + #Φ_a R₁(x₁))`. {lean New.Data.totalRemainder_eq}
- Counting places: `f = #Φ_a · φ(q₀)`; `#Φ_a` is the number `T = q₁/q₀` fixed by the data, with `q₁` the order of the root of unity that generates the field over `K`; and `T ≤ #Φ_b · log b`. {lean New.Data.f_eq_card_aPlaces_mul} {lean New.Data.card_aPlaces} {lean New.Data.towerDeg_le_card_bPlaces_mul}

## Proof
1. The numbers `m`, `a`, `log b` and `#Φ_a` are positive, from the recorded logarithmic bounds of the data. {lean lines 38-43}
2. `#Φ_a ≤ #Φ_b log b` by counting places, so `#Φ_b > 0` and `#Φ_a / #Φ_b ≤ log b`. {lean lines 44-49}
3. The main inequality divided by `m` gives `rem ≤ f a log⁵ b / m`. {lean lines 50-51}
4. Solving the total remainder through the remainder for `R(x)`: `R(x) = rem / (a #Φ_b) + R(x₁) − (#Φ_a / #Φ_b) R₁(x₁)`. {lean lines 52-56}
5. With step 3, and `R(x₁) ≤ |R(x₁)|`, `−R₁(x₁) ≤ |R₁(x₁)|`: `R(x) ≤ f a log⁵ b / (m a #Φ_b) + |R(x₁)| + (#Φ_a / #Φ_b) |R₁(x₁)|`. {lean lines 57-60}
6. As `f = #Φ_a φ(q₀)`, the first term is `φ(q₀) (#Φ_a / #Φ_b) log⁵ b / m`. {lean lines 61-65}
7. By step 2, `#Φ_a / #Φ_b ≤ log b` in both places, which gives `R(x) ≤ φ(q₀) log⁶ b / m + |R(x₁)| + log b · |R₁(x₁)|`. {lean lines 66-67}

## About this proof
The bound at admissible data turns the main inequality, a statement about prime sums at the `a`-places, into a statement about one remainder `R(x)`. The total remainder is exactly `a` times `#Φ_b (R(x) − R(x₁)) + #Φ_a R₁(x₁)`, so dividing the main inequality by `m a #Φ_b` isolates `R(x)` up to the remainders at the larger cut-off `x₁`. The price is the ratio `#Φ_a / #Φ_b`, which the data keep below `log b`: there are at least `#Φ_a / log b` chosen `b`-places. That ratio is why the main term carries `log⁶ b` and not `log⁵ b`, and why the `R₁(x₁)` term carries a factor `log b`. All the depth is in the main inequality.

## Not opened
- The proof of the main inequality.
- The proof that the total remainder equals `a (#Φ_b (R(x) − R(x₁)) + #Φ_a R₁(x₁))` (sums of the prime sums over the places by class).
- How the data choose the `b`-places, and why there are at least `#Φ_a / log b` of them.
