## What this proof uses
- Standing assumptions: a CM field `E`, the Galois group `Gal(ℚ̄/E)` and a chosen complex conjugation `c`; a prime `ℓ` and the ring `O` of integers of a finite extension of `ℚ_ℓ`; a finite set `S₀` of finite places and an element `g₀`; a Selmer datum `T` for `S₀` and `g₀` over `O`, with coordinates indexed by a finite set `n`; an index `i` of the data. {lean New.Selmer.SelmerDatum.exists_length_tiedSelmer_le} {lean New.Selmer.SelmerDatum}
- The hypotheses: `Q` is a set of tied primes for `S₀`, `V`, `W` and `L` with first prime `P₀` and data `ξ`; `V_i(g)` holds exactly when `g` acts trivially on `T` modulo `ℓ^μ`; `μ < L`; `q ∣ ℓ^μ`. {lean New.Selmer.IsTiedPrimes}
- The conclusion (7.4.91): for some places `A_v` of `ℚ̄` over each finite place `v` of `E` and some finite set `R` of primes, the tied Selmer group of `T` for `Q` modulo `q` has length at most that of the dual Selmer group for `A` and `R` plus the places term of `T`, all in `ℕ ∪ {∞}`. {lean New.Selmer.SelmerDatum.exists_length_tiedSelmer_le} {lean New.Selmer.SelmerDatum.dualSelmer} {lean New.Selmer.SelmerDatum.placesTerm}
- Tied Selmer groups: modulo `q`, the cocycles with values in `(O/q)^n`, unramified outside the places `S` of `T`, the primes of `Q` and their conjugates, that vanish at `T`'s element `γ_*` and obey the local conditions of `T` and the ties of `Q`. {lean New.Selmer.SelmerDatum.tiedSelmer} {lean New.Selmer.tieRelations} {lean New.Selmer.SelmerDatum.localRelations}
- The places term is the sum of the local terms at the places of `T` prime to `ℓ`. {lean New.Selmer.SelmerDatum.placesTerm}
- Counts: `len` is the length of an `O`-module, in `ℕ ∪ {∞}`; `S′` is `S ∪ I ∪ Ī` for `I = Q \ {P₀}` and `Ī` its image under `c`, `f` the number of infinite places of `E`, and `k = #S′ + f`. {lean New.Selmer.unionWithConj} {lean New.Core.numInfPlaces}
- The setting (7.4.81): for places `A_v`, `Z(∅)` is the module of cocycles with values in `(O/q)^n`, unramified outside `S′`, whose restriction at each `A_v`, `v ∈ S′`, lies in `Λ_v`, the module of local cocycles at `A_v` obeying the local conditions and the ties. {lean New.Selmer.SelmerDatum.tiedSetting} {lean New.RelationSetting.cocycles} {lean New.Selmer.localCocycles}
- Evaluation at `γ_*` (7.4.86): for any `A`, `len (O/q)^n + len Sel(Q) ≤ len Z(∅)`, where `Sel(Q)` is the tied Selmer group modulo `q`. {lean New.Selmer.SelmerDatum.length_add_length_tiedSelmer_le}
- Greenberg–Wiles (7.4.87): for any `A`, some finite `R` has `len Z(∅) + k · len (O/q)^n ≤ len Sel* + len (O/q)^n + Σ_{v ∈ S′} len Λ_v`, with `Sel*` the dual Selmer group for `A` and `R`. {lean New.Selmer.SelmerDatum.exists_length_cocycles_le}
- The local modules (7.4.90): for some `A`, `Σ_{v ∈ S′} len Λ_v ≤ k · len (O/q)^n + ` the places term. {lean New.Selmer.SelmerDatum.exists_sum_length_localCocycles_tied_le}

## Proof
1. Choose `A` by the local modules (7.4.90), then `R` by Greenberg–Wiles (7.4.87) for this `A`. {lean lines 531-542}
2. `(1 + k) · len (O/q)^n` is finite, so it suffices to prove the bound after adding it to both sides. {lean lines 543-547}
3. Then chain evaluation at `γ_*`, Greenberg–Wiles and the local bound: `len (O/q)^n + k · len (O/q)^n + len Sel(Q) ≤ len Z(∅) + k · len (O/q)^n ≤ len Sel* + len (O/q)^n + Σ len Λ_v ≤ len (O/q)^n + k · len (O/q)^n + len Sel* +` the places term. {lean lines 548-555}

## About this proof
This is the counting step of the Selmer argument: it bounds the tied Selmer group by its dual, up to local terms. The global input is the Greenberg–Wiles inequality (7.4.87), which compares the cocycles `Z(∅)` with local conditions on `S′` to the dual Selmer group, at the cost of the local modules `Λ_v`. Two bounds make the comparison usable. Evaluation at `γ_*` (7.4.86) shows that `Z(∅)` is longer than `Sel(Q)` by at least `len (O/q)^n`. The local modules together cost at most `k · len (O/q)^n` plus the places term. The term `k · len (O/q)^n` then appears on both sides and cancels, which needs it finite, and it is, as `q ≠ 0` (it divides `ℓ^μ`) and `n` is finite, so `(O/q)^n` has finite length. Its user is 7.4.158, which bounds the tied Selmer group by the global term plus the places term.

## Not opened
- The proofs of the Greenberg–Wiles inequality, evaluation at `γ_*` and the local bound.
- The definitions of tied primes, the dual Selmer group, local cocycles and the local terms, beyond the words above.
