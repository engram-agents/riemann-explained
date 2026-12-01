## What this proof uses
- Standing assumptions: a CM field `E`, the Galois group `Gal(ℚ̄/E)` and a chosen complex conjugation `c`; a prime `ℓ` and the ring `O` of integers of a finite extension of `ℚ_ℓ`; a finite set `S₀` of finite places and an element `g₀`; a Selmer datum `T` for `S₀` and `g₀` over `O`, with coordinates indexed by a finite set `n`; an index `i` of the data and their slopes. {lean New.Selmer.SelmerDatum.length_tiedSelmer_le_of_isUnit} {lean New.Selmer.SelmerDatum}
- The hypotheses: `Q` is a set of tied primes for `S₀`, `V`, `W` and `L` with first prime `P₀` and data `ξ`; `V_i(g)` holds exactly when `g` acts trivially on `T` modulo `ℓ^μ`; `μ < L`; `q ∣ ℓ^μ`. {lean New.Selmer.IsTiedPrimes}
- The unit member: some member `z` of the tied Selmer group of `T` for `Q` modulo `q` has a value with a unit coordinate. {lean New.Selmer.SelmerDatum.length_tiedSelmer_le_of_isUnit}
- The condition at new primes: for every new auxiliary prime `P` for `i` with data `l`, each member of the tied Selmer group modulo `q` takes at `φ` and `φ^{-c}` the values at `γ` and `γ^{-c}` of a class with the ties of `Q` that may also ramify at `P` and `P̄`; `φ`, `γ` are `P`'s Frobenius element and tame generator, and `g^{-c}` is the inverse of the conjugate of `g` by `c`. {lean New.Selmer.IsNewAuxiliaryPrime} {lean New.Selmer.SelmerDatum.frobInTameImage}
- The conclusion (7.4.158): the tied Selmer group of `T` for `Q` modulo `q` has length at most the global term plus the places term of `T`, both in `ℕ ∪ {∞}`. {lean New.Selmer.SelmerDatum.globalTerm} {lean New.Selmer.SelmerDatum.placesTerm}
- Tied Selmer groups: modulo `q`, the Selmer module of `T` with coefficients `O/q`, unramified outside the places of `T`, `Q` and the conjugates of `Q`, under the relations of `T` (its local conditions and vanishing at its element `γ_*`) and the ties of `Q` (next line). {lean New.Selmer.SelmerDatum.tiedSelmer}
- The ties of `Q`: `z(γ_v) = s · z(φ_v)` and `z(γ_v^{-c}) = s · z(φ_v^{-c})` for `v ∈ Q`, with `γ_v`, `φ_v` the tame generator and Frobenius element in the data of `v` and `s` its slope for `i`. {lean New.Selmer.tieRelations}
- The two terms: the places term is the sum of the local terms at the places of `T` prime to `ℓ`; the global term is the supremum over `b ≠ 0` of the lengths of the modules of Galois-equivariant maps from `(O/b)^n` to its dual, twisted by the cyclotomic character, on which `g` acts through its conjugate by `c`. {lean New.Selmer.SelmerDatum.placesTerm} {lean New.Selmer.SelmerDatum.globalTerm}
- Counting (7.4.91): with the hypotheses on `Q`, `V`, `μ` and `L` and `q ∣ ℓ^μ`, for suitable places `A_v` of `ℚ̄` over each finite place `v` of `E` and a finite set `R` of primes, the tied Selmer group modulo `q` is no longer than its dual Selmer group, for `A` and `R`, plus the places term. {lean New.Selmer.SelmerDatum.exists_length_tiedSelmer_le} {lean New.Selmer.SelmerDatum.dualSelmer}
- The dual bound (7.4.118): with the same hypotheses and any `A` and `R`, if a member `z` of the tied Selmer group modulo `q` has a value with a unit coordinate and meets the condition at every new auxiliary prime, the dual Selmer group has length at most the global term. {lean New.Selmer.SelmerDatum.length_dualSelmer_le}

## Proof
1. Take the member `z` with a value with a unit coordinate. {lean lines 461-461}
2. Counting (7.4.91) gives places `A` and a set `R` such that the tied Selmer group is no longer than its dual Selmer group plus the places term. {lean lines 462-465}
3. As a member, `z` meets the condition at every new auxiliary prime and has a value with a unit coordinate, so the dual bound (7.4.118) bounds the dual Selmer group by the global term; adding the places term gives the bound. {lean lines 466-468}

## About this proof
This bounds the length of a tied Selmer group in two inequalities: counting (7.4.91) compares it with a dual Selmer group, up to the places term, and the dual bound (7.4.118) bounds the dual by the global term. The second needs one member with a value with a unit coordinate that meets the condition at the new auxiliary primes; the hypothesis asks the condition of every member, and the proof uses it only for that one. Its user, the bound from Frobenius (7.4.159), removes the unit hypothesis by passing to the exponent.

## Not opened
- The proofs of counting (7.4.91) and of the dual bound (7.4.118).
- The definitions of tied primes, new auxiliary primes, the dual Selmer group, the local and global terms, and the relations and ties, beyond the words above.
