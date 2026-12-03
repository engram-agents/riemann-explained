## What this proof uses
- The setting: For a number field `K` and a commutative ring `R`, `B` is a discrete `R`-module for the Galois group of `K`, killed by `m`, fixed by complex conjugations and unramified outside a finite set `S` of primes, each `v ∈ S` with a local condition, a module of functions containing the local coboundaries. {lean New.RelationSetting}
- The subgroup: An open normal subgroup `U` of the Galois group fixes `B` and the `m`-th roots of unity, and contains no complex conjugation. {lean New.RelationSetting}
- Cocycles: `Z(P)` is the module of continuous cocycles with values in `B` that obey the local condition at each `v ∈ S`, vanish at complex conjugations and are unramified outside `S ∪ P`; it grows with `P`. `A_v` is the module of local cocycles at `v` that obey its condition. {lean New.RelationSetting.cocycles} {lean New.RelationSetting.cocycles_mono} {lean New.RelationSetting.localCocycles}
- Relations: A relation off `T` is a locally constant `y` from the Galois group to `B^∨ = Hom(B, ℚ/ℤ)`, zero outside `U`, a homomorphism on `U` with `y(g u g⁻¹) = cyc(g) · y(u) ∘ g⁻¹` for `cyc` the cyclotomic character modulo `m`, unramified outside `T`, and with the reciprocity below. {lean New.RelationSetting.relations}
- Reciprocity: For distinct split primes outside `T`, a relation's values at their Frobenius elements give, for each `z ∈ Z(P)`, `P` those primes, a linear relation among the values of `z` at their tame generators. {lean New.RelationSetting.relations}
- Avoiding: `p` can be avoided when it is prime to `m`, no prime of `S` divides it, and the inertia groups above its primes lie in `U`. {lean New.RelationSetting.Avoids}
- Split primes: For avoidable `p` there are a level `q` in every prime of `S`, distinct split primes `𝔭_i`, `i ∈ ι`, with Frobenius elements `φ_i ∈ U` that detect roots and tame generators `γ_i`, and a finite `T ⊇ S` of primes not dividing `p`. Each family `ν_i ∈ B^∨` with `∑ ν_i(z(γ_i)) = 0` for all `z ∈ Z({𝔭_i})` is `(y(φ_i))_i` for some relation `y` off `T`. {lean New.RelationSetting.exists_splitPlaces_forall_exists_mem_relations}
- Tame values: If the primes of `S` divide `q`, a cocycle in `Z(P)` vanishes at the tame generator of a split prime not in `P`, being unramified there. {lean New.RelationSetting.apply_eq_zero_of_notMem}
- Few cocycles: Let `K` be totally complex, `B` finite, killed by `ℓ^r`, `r ≠ 0`, fixed by `U`, and `σ` of `ℓ`-adic cyclotomic character `1`, central modulo `U`, with `ρ(σ) − 1` injective on `B`. If the `φ_i` detect roots, at most `#B^(#ι + 1)` cocycles vanishing on `I` are trivialised above `q` and infinity; `I` is the inertia above the other primes prime to `q`. {lean New.IsLargeLevel.SplitPlaces.hasFewCocycles_of_central}
- Counting: If `q` lies in every prime of `S`, the bound of few cocycles holds, and each `z ∈ Z(∅)` lies in `Z({𝔭_i})` and vanishes at every `γ_i`, then `#Z(∅) · #B^(#S + r₂) ≤ #F · #B · ∏_{v ∈ S} #A_v`, with `F` the families `ν` killing `∑ ν_i(z(γ_i))` for all `z ∈ Z({𝔭_i})`, and `r₂` the number of infinite places. {lean New.selmerZ1.card_relations_ge}

## Proof
1. Here `m = ℓ^r`. Split primes for `p` give `q`, the `𝔭_i` with `φ_i` and `γ_i`, and `T ⊇ S` with no prime dividing `p`; this is the `T` claimed. {lean lines 592-594}
2. As `σ` fixes no nonzero element of `B`, `ρ(σ) − 1` is injective. With `B` killed by `ℓ^r` and fixed by `U`, few cocycles bounds the trivialised cocycles by `#B^(#ι + 1)`. {lean lines 595-600}
3. Counting gives the inequality with `#F` in place of `#(relations off T)`: `Z(∅) ⊆ Z({𝔭_i})` as cocycles grow with `P`, and tame values makes each `z ∈ Z(∅)` vanish at every `γ_i`, no `𝔭_i` being in `∅`. {lean lines 601-606}
4. By split primes each `ν ∈ F` is `ν_i = y(φ_i)` for a relation `y` off `T`. Choosing one such `y` for each `ν` is injective, as `ν` is read off from `y` at the `φ_i`, so `#F ≤ #(relations off T)`. {lean lines 607-612}
5. Chaining the two bounds gives the claim. {lean lines 613-613}

## About this proof
This is the lower-bound half of the Greenberg–Wiles formula (Darmon–Diamond–Taylor, Theorem 2.19) in the form the book needs. The relations off `T` stand in for the dual Selmer group: they are what the restrictions of dual cocycles to `U` look like. A family of split primes, chosen so that `p` is avoided, turns forms on cocycle values at tame generators into relations. The element `σ` bounds the cocycles that are trivial at those primes, and the counting lemma converts that bound into the inequality. The extra factor `#B` comes from the `#B` coboundaries. Its user 7.4.87 applies it to the tied Selmer setting.

## Not opened
- The proofs of the lemmas listed under Uses.
- The definitions of split places, tame generators, detecting roots and trivialised cocycles, beyond the words above.
