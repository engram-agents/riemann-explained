## What this proof uses
- Standing assumptions: a CM field `E`, the Galois group `Gal(ℚ̄/E)` and a chosen complex conjugation `c`; a prime `ℓ` and the ring `O` of integers of a finite extension of `ℚ_ℓ`; a finite set `S₀` of finite places and an element `g₀`; a Selmer datum `T` for `S₀` and `g₀` over `O`; an index `i` of the data and their slopes. {lean New.Selmer.SelmerDatum.length_tiedSelmer_pow_le} {lean New.Selmer.SelmerDatum}
- The hypotheses: `Q` is a set of tied primes for `S₀`, `V`, `W` and `L` with first prime `P₀` and data `ξ`; `V_i(g)` holds exactly when `g` acts trivially on `T` modulo `ℓ^μ`; `μ < L`; `ϖ` is a uniformiser with `ϖ^m ∣ ℓ^μ`. {lean New.Selmer.SelmerDatum.length_tiedSelmer_pow_le} {lean New.Selmer.IsTiedPrimes}
- The condition at new primes: for all `1 ≤ k ≤ m` and every new auxiliary prime `P` for `i` with data `l`, each member of the tied Selmer group modulo `ϖ^k` takes at `φ` and `φ^{-c}` the values at `γ` and `γ^{-c}` of a class with the ties of `Q` that may also ramify at `P` and `P̄`; `φ`, `γ` are `P`'s Frobenius element and tame generator. {lean New.Selmer.IsNewAuxiliaryPrime} {lean New.Selmer.SelmerDatum.frobInTameImage}
- The conclusion (7.4.159): the tied Selmer group of `T` for `Q` modulo `ϖ^m` has length at most the global term plus the places term of `T`, both in `ℕ ∪ {∞}`. {lean New.Selmer.SelmerDatum.globalTerm} {lean New.Selmer.SelmerDatum.placesTerm}
- Tied Selmer groups: modulo `q`, the Selmer module of `T` with coefficients `O/q`, unramified outside the places of `T`, `Q` and the conjugates of `Q`, under the relations of `T` (its local conditions and vanishing at its element `γ_*`) and the ties of `Q` (next line). {lean New.Selmer.SelmerDatum.tiedSelmer} {lean New.Selmer.unionWithConj} {lean New.Selmer.SelmerDatum.classRelations}
- The ties of `Q`: `z(γ_v) = s · z(φ_v)` and `z(γ_v^{-c}) = s · z(φ_v^{-c})` for `v ∈ Q`, with `γ_v`, `φ_v` the tame generator and Frobenius element in the data of `v`, `s` its slope for `i`, and `g^{-c}` the inverse of the conjugate of `g` by `c`. {lean New.Selmer.tieRelations}
- Passage to the exponent (7.4.148): for a uniformiser `ϖ`, a Selmer module modulo `ϖ^m` is no longer than the same module modulo `ϖ^k` for some `k ≤ m`, and if `k ≠ 0` the latter has a member with a value with a unit coordinate. {lean New.Selmer.exists_length_selmerModule_pow_le}
- The bound at unit level (7.4.158): with the hypotheses on `Q`, `V`, `μ` and `L` and `q ∣ ℓ^μ`, if the tied Selmer group modulo `q` has a member with a value with a unit coordinate and the condition at new primes holds modulo `q`, its length is at most the global term plus the places term. {lean New.Selmer.SelmerDatum.length_tiedSelmer_le_of_isUnit}

## Proof
1. Passage to the exponent, for the tied Selmer group, gives `k ≤ m` such that modulo `ϖ^m` it is no longer than modulo `ϖ^k`, and if `k ≠ 0` the group modulo `ϖ^k` has a member with a value with a unit coordinate. So it suffices to bound the length modulo `ϖ^k`. {lean lines 488-491}
2. Split on `k`. If `k = 0`, the coefficients `O/ϖ^0` are zero, so the group modulo `ϖ^0` has length `0`, which is at most the bound. {lean lines 492-494}
3. If `k ≠ 0`, then `ϖ^k ∣ ϖ^m ∣ ℓ^μ` and `1 ≤ k ≤ m`, so the bound at unit level with `q = ϖ^k`, that member and the condition at level `k` gives the bound. {lean lines 495-496}

## About this proof
This drops the unit hypothesis from the bound at unit level (7.4.158). Passing to the exponent, the tied Selmer group modulo `ϖ^m` is no longer than the group modulo some `ϖ^k` with `k ≤ m`; that group is zero if `k = 0`, and otherwise has a member with a value with a unit coordinate, where the bound at unit level applies with `q = ϖ^k`. Since `k` is not known in advance, the condition at new primes is assumed at every level `1 ≤ k ≤ m`. Its user is the descent step for tied primes (7.4.162).

## Not opened
- The proofs of passage to the exponent (7.4.148) and the bound at unit level (7.4.158).
- The definitions of tied primes, new auxiliary primes, Selmer modules, the relations and ties, and the global and places terms, beyond the words above.
