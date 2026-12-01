## What this proof uses
- Standing assumptions: a prime `ℓ`; a ring `A` that is an absolutely integrally closed local domain in which, of any two elements, one divides the other, with `ℓ` a unit in `A`; a functor `Y` from commutative rings to sets with a map `s : Y → h_A`; a ring `P`, a point `ξ ∈ Y(P)`, a valuative lift `z` of `ξ`, and a maximal ideal `q` of `P`. {lean New.Variety.ResiduePlace.isTestCohomEquiv_closedFibre_killingPlaces}
- Killing places: `W_q ⊆ W`, in the space of places `W` of `z`, is the subfunctor of points that give every `t ∈ q` the value `0`. {lean New.Variety.ResiduePlace.killingPlaces}
- The conclusion: with `W₀ ⊆ W` the preimage of the closed fibre of `Y` (the points whose structure map kills the maximal ideal `m_A` of `A`), the map from `W₀ ∩ W_q` into `W_q` induces isomorphisms on cohomology with `ℤ/ℓ` on test rings. {lean New.Variety.zeroPoints} {lean New.Variety.IsTestCohomEquiv}
- Subrings: for `γ : A → κ(q)`, `A → P` (the structure map `s` gives for `ξ`) followed by `P → κ(q)`, the absolutely integrally closed subrings of `κ(q)` containing the image of `γ`; for such `B` and an ideal `J` of `A`, `J B` is the ideal of `B` that `γ(J)` generates. {lean New.Variety.absIntegrallyClosedSubrings} {lean New.Variety.absIntegrallyClosedSubrings.extendedIdeal} {lean New.Variety.baseRingMap}
- Places finite on `B`: for an ideal `J` of `A`, the points `y` of `W_q` whose structure map from `A` kills `J` and at which every element of `B` is the residue of some `t ∈ P` that has a value at `y`. {lean New.Variety.ResiduePlace.placesFiniteOn}
- Acyclicity: `G → h_R` on test rings is acyclic over `Λ` when pulling back gives a bijection from the locally constant `Λ`-valued functions on `Spec R` onto `H⁰(G, Λ)`, and `Hⁿ(G, Λ) = 0` for `n > 0`. {lean New.Variety.IsAcyclicOver}
- The acyclic places (`exists_isAcyclicOver_placesFiniteOn`): for a prime ideal `J` of `A` and `B` as above, the places in `W_q` finite on `B` that kill `J`, on test rings, have a map to `h_{B / J B}` that is acyclic over `ℤ/ℓ`. {lean New.Variety.ResiduePlace.exists_isAcyclicOver_placesFiniteOn}
- Between acyclic functors (`IsAcyclicOver.isCohomEquiv`): if `G` is acyclic over a domain `R` and `G′` over a domain `R′`, every map `G′ → G` induces isomorphisms on cohomology. {lean New.Variety.IsAcyclicOver.isCohomEquiv}
- A surjective image of an absolutely integrally closed ring is absolutely integrally closed. {lean New.Variety.IsAbsIntegrallyClosed.of_surjective}
- Values of the base: for `d ∈ A`, a point `x` of `W` gives the image of `d` in `P` the value that the structure map of `x` gives `d`. {lean New.Variety.ResiduePlace.baseRingMap_mem_placeGraph}
- Images and density: a monomorphism `g` with image `U ⊆ F` induces isomorphisms on cohomology exactly when the inclusion `U → F` does; if `U` is dense, its inclusion does; `U = F` is dense. A map injective at every ring is a monomorphism. {lean New.Variety.isCohomEquiv_iff_range} {lean New.Variety.IsCohomDense.isCohomEquiv} {lean New.Variety.IsCohomDense.of_top_le} {lean New.Variety.mono_of_app_injective}
- Composites: if `α′` induces isomorphisms on cohomology, then `α′` followed by `α` does exactly when `α` does. {lean New.Variety.IsCohomEquiv.comp_iff}

## Proof
1. Let `B ⊆ κ(q)` be the image of `γ`, absolutely integrally closed as a surjective image of `A`, and `T_J` the places in `W_q` finite on `B` that kill `J`. Every point of `W_q` lies in `T_⊥`, and `T_⊥` and `T_{m_A}` have acyclic maps to `h_B` and `h_{B / m_A B}`. {lean lines 528-539}
2. `B` is a domain as a subring of `κ(q)`, and so is `B / m_A B`: `A → B` is onto with kernel inside `m_A`, so `m_A B`, the image of `m_A`, is prime. So the inclusion `T_{m_A} ⊆ T_⊥` induces isomorphisms on cohomology, and so does `T_⊥ ⊆ W_q`, as `T_⊥` is all of `W_q`. {lean lines 540-548}
3. The map from `W₀ ∩ W_q` into `W_q` is injective with image `T_{m_A}`, so it suffices that the inclusion of `T_{m_A}` does. That inclusion is `T_{m_A} ⊆ T_⊥` followed by `T_⊥ ⊆ W_q`, two equivalences. {lean lines 549-563}

## About this proof
This is the maximal case of proper base change for the space of places. Over a maximal ideal `q`, all of `W_q` and its part over the closed fibre are places finite on the image `B` of `A` in `κ(q)`, killing `⊥` and `m_A`. Each has the cohomology of the spectrum of a domain, `B` and `B / m_A B`, so the inclusion between them is an isomorphism on cohomology. The acyclicity is the lemma `exists_isAcyclicOver_placesFiniteOn`, proved by Zorn's lemma and Mayer–Vietoris. Its user is `isTestCohomEquiv_closedFibre`, which reduces to this case.

## Not opened
- The proofs of `exists_isAcyclicOver_placesFiniteOn`, `IsAcyclicOver.isCohomEquiv`, the density lemmas and `IsAbsIntegrallyClosed.of_surjective`.
- The definitions of the space of places, valuative lifts, test rings, cohomology on test rings, density and locally constant coefficients, beyond the words above.
