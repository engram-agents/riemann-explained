## What this proof uses
- Standing assumptions: a CM field `E` and the Galois group `Gal(ℚ̄/E)`; a prime `ℓ` and the ring `O` of integers of a finite extension of `ℚ_ℓ`; a finite set `S₀` of finite places and an element `g₀`; and finitely many Selmer data `T_i` for `S₀` and `g₀`, of ranks `n_i`. {lean New.Selmer.SelmerDatum}
- The data: conditions `V_i` on Galois elements, a set `W`, levels `μ` and `L`, a first prime `P₀`, and a set `Q` of tied primes for `S₀`, `V`, `W` and `L` with first prime `P₀` and data `ξ` (7.4.13). {lean New.Selmer.exists_isTiedPrimes_length_tiedSelmer_le} {lean New.Selmer.IsTiedPrimes}
- The hypotheses: `V_i(g)` holds exactly when `g` acts trivially on `T_i` modulo `ℓ^μ`; `μ < L`; `ϖ` is a uniformiser with `ϖ^m ∣ ℓ^μ`; and the residue field of `O` has more than `2 n_i m + 1` elements for each `i`. {lean New.Selmer.exists_isTiedPrimes_length_tiedSelmer_le}
- The conclusion (7.4.162): there is a set `Q′` of tied primes for the same `S₀`, `V`, `W`, `L` and `P₀`, with data `ξ′`, such that `#Q′ ≤ #Q + total(Q, ξ)` and, for each `i`, the tied Selmer group of `T_i` for `Q′` modulo `ϖ^m` has length at most the global term plus the places term of `T_i`. {lean New.Selmer.exists_isTiedPrimes_length_tiedSelmer_le}
- The total (7.4.160): `total(Q, ξ)` is the sum, over all data `i` and all levels `1 ≤ k ≤ m`, of the lengths of the tied Selmer groups of `T_i` for `Q` modulo `ϖ^k`. {lean New.Selmer.totalTiedLength}
- Adding a prime (7.4.42): a new auxiliary prime `P` for `i` with data `l` may be added to `Q`, with any slope `τ` for datum `i` and slope `0` for the others; the result is again a set of tied primes with first prime `P₀`. {lean New.Selmer.IsTiedPrimes.insert_of_isNewAuxiliaryPrime}
- The bound from Frobenius (7.4.159): for tied primes, `V_i` as above, `μ < L` and `ϖ^m ∣ ℓ^μ` (no condition on the residue field), if the condition of the next line holds for all `1 ≤ k ≤ m` and all new auxiliary primes `P` for `i`, the tied Selmer group of `T_i` modulo `ϖ^m` has the bound of the conclusion. {lean New.Selmer.SelmerDatum.length_tiedSelmer_pow_le}
- Its condition: every member of the tied Selmer group modulo `ϖ^k` takes at `φ` and `φ^{-c}`, for `P`'s Frobenius element `φ` and tame generator `γ`, the values at `γ` and `γ^{-c}` of a class with the ties of `Q` that may also ramify at `P` and `P̄`. {lean New.Selmer.SelmerDatum.length_tiedSelmer_pow_le}
- A drop of the total (7.4.161): if, for a new auxiliary prime `P` for `i` with data `l`, some `1 ≤ k ≤ m` and the residue field as above, some member modulo `ϖ^k` fails that condition, then `P` can be added with a unit slope `s` for `i` and slope `0` for the others so that the total drops. {lean New.Selmer.exists_slope_totalTiedLength_lt}

## Proof
1. Among the sets of tied primes with first prime `P₀` whose size plus total is at most `#Q + total(Q, ξ)`, take `(Q′, ξ′)` with the least total; `(Q, ξ)` itself is one, so such sets exist. {lean lines 589-597}
2. As the total is at least `0`, `#Q′ ≤ #Q + total(Q, ξ)`. For the length bound, the bound from Frobenius (7.4.159) for each `i` reduces it to the condition at every new auxiliary prime `P` for `i` and every `1 ≤ k ≤ m`. {lean lines 598-599}
3. Suppose it fails at some `P` with data `l` and some `k`. A drop of the total (7.4.161) gives a unit slope `s`; let `ξ″` be `ξ′` with `P` given data `l`, slope `s` for `i` and `0` for the others. {lean lines 600-603}
4. Adding `P` raises the size by one and lowers the total by at least one, so the size plus total of `(Q′ ∪ {P}, ξ″)` is at most that of `(Q′, ξ′)`. {lean lines 604-608}
5. So `(Q′ ∪ {P}, ξ″)` is a set of tied primes (7.4.42) of size plus total at most `#Q + total(Q, ξ)`, with a smaller total than `(Q′, ξ′)`, contradicting the choice of `(Q′, ξ′)`. {lean lines 609-610}

## About this proof
This is the descent step for tied primes. It takes a set of tied primes as small in total length as allowed, and shows that its tied Selmer groups are already as small as the bound from Frobenius (7.4.159) asks. If the bound's condition failed at some new prime, that prime could be added with a unit slope and the total length would drop by more than the one prime it costs (7.4.161), against minimality. Its user is the descent theorem for tied primes (7.4.164).

## Not opened
- The proofs of the bound from Frobenius (7.4.159), the drop of the total (7.4.161) and adding a prime (7.4.42).
- The definitions of tied primes, new auxiliary primes, the tied Selmer groups, the global and places terms, beyond the words above.
