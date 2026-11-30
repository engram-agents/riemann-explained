## What this proof uses
- Standing assumptions: parameters `P`, with the prime `d`, the modulus `q₀` and its totient `φ(q₀)`, and admissible data `D` for `P`, with the scales `x` and `b`, the second cut-off `x₁`, the long order `a = x b` (the prime sums run to `a`), and the weight `κ` on the places.
- The data: among its fields, the set `Φ_b` of `b`-places, which are `≡ −1` modulo `q₀`. {lean New.Data}
- The `a`-places `Φ_a`: the places `≡ 1` modulo `q₀`. {lean New.Data.aPlaces}
- The prime sum at a place `τ`: `s_fin(a, τ) = Σ_{1 ≤ n ≤ a} Λ_K(n) (a/n − κ(−nτ))₊`, with `Λ_K(n) = Λ(n)(1 − χ_K(n))`, `Λ` the von Mangoldt function and `χ_K` the Legendre symbol `(·/d)`; `−nτ` is the product of `τ` with the place of `−n`, and `(·)₊` is the positive part. {lean New.Data.primeSum}
- The main prime sum: `s_main = a (log a − log κ̄ + c₁)`, with `log κ̄` the mean of `log κ(τ)` over all `f` places and `c₁` the constant of the remainder at `q = 1`. {lean New.Data.mainPrimeSum}
- The total remainder: `rem = Σ_{τ ∈ Φ_a} (s_fin(a, τ) − s_main)`. {lean New.Data.totalRemainder}
- The remainder: `R_q(y) = Σ_{n ≤ y} λ(n)(1/n − 1/y) − log y / φ(q) − c_q`, with `λ(n) = Λ_K(n)` for `n ≡ 1` modulo `q` and `0` otherwise, and `c_q = Re G_q(1)`, `G_q = (Σ_ψ (L'/L(ψχ_K) − L'/L(ψ)) − 1)/φ(q)` over the Dirichlet characters `ψ` modulo `q`, with the `L`-functions made entire. {lean New.primeRemainder} {lean New.lambdaKResidueClass}
- The sum of the prime sums (1.4.11): `Σ_{τ ∈ Φ_a} s_fin(a, τ)` is `a (#Φ_b (R_{q₀}(x) − R_{q₀}(x₁)) + #Φ_a R₁(x₁))` plus `a (#Φ_a (log x₁ + c₁) + #Φ_b log(x/x₁) / φ(q₀))`. {lean New.Data.sum_aPlaces_primeSum}
- The main term (1.4.13): `#Φ_a s_main = a (#Φ_a (log x₁ + c₁) + #Φ_b log(x/x₁) / φ(q₀))`, the same main term. {lean New.Data.card_aPlaces_mul_mainPrimeSum}

## Proof
1. Split the sum: `rem = Σ_{τ ∈ Φ_a} s_fin(a, τ) − #Φ_a s_main`. By the sum of the prime sums the first term is the remainder part plus the main term, and by the main term lemma `#Φ_a s_main` is exactly that main term, so `rem = a (#Φ_b (R_{q₀}(x) − R_{q₀}(x₁)) + #Φ_a R₁(x₁))`. {lean lines 181-182}

## About this proof
On average over the `a`-places, the prime sum `s_fin(a, τ)` has the expected value `s_main`, and the total remainder adds up the deviations from it. This lemma says the deviations are remainders `R_q`, which tend to `0` for odd `d` prime to `q`: `#Φ_b` copies of the change of `R_{q₀}` between the two cut-offs `x₁` and `x`, and `#Φ_a` copies of `R₁` at `x₁`, all times `a`. The work is in 1.4.11: the split at the second cut-off `x₁`, the modulus `1` at the cut-off `x₁`, and what the `b`-places contribute all come from its proof, which this reading does not open; this proof only subtracts the main term (1.4.13). Its user (1.4.61) solves the identity for `R_{q₀}(x)`, bounds the total remainder by the main inequality, and so bounds `R_{q₀}(x)` by `φ(q₀) log⁶ b / m + |R_{q₀}(x₁)| + log b · |R₁(x₁)|`.

## Not opened
- The proofs of the sum of the prime sums (1.4.11) and of the main term (1.4.13).
- Why `R_q(y) → 0` for odd `d` prime to `q`: the remainder's definition states it, and another result proves it.
