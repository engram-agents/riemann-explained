## What this proof uses
- Standing assumptions: data `D` for parameters `P`; a prime `ℓ` with `ιℓ : ℂ ≃ ℚ̄_ℓ`; a twist `ϑ`, and `ψ` the `ℓ`-adic avatar of `ϑ⁻¹`; a descent pair `O` over the field `E` of the data, of rank `#r` with index set `r`; a group-algebra element `e₀`; a space `Z` of forms; `N` the chosen group order of the data.
- The hypotheses: `ϑ` is auxiliary for the bad places with ramification at most `ram`; `sel` is finite; `Z` is spanned by lift generators with no bound on the Selmer length; `v₀ ≠ 0` is a lift generator for `sel`.
- Lift generators, where they live: a lift generator is a form in `Z`. {lean New.Selmer.IsLiftGenerator}
- Their type: the form is in the range of the type projection for a type `c` in lift setting, and that range lies inside the image of `e₀`. {lean New.Selmer.IsLiftGenerator}
- What they lift: the form lifts a system of Hecke eigenvalues with a main summand `R` for a descent pair `V` whose unitary character times that of `ϑ` is that of `O`; the twist of `R` by `ψ` has a Selmer group with divisible coefficients of length at most `sel`. {lean New.Selmer.IsLiftGenerator}
- The eigenvalue bound: `sel + 2t′ ram + #r loc_ℓ + e_ℓ`, with `t′` the rank difference of `O`, `loc_ℓ` the local defect bound and `e_ℓ` the error term. {lean New.Selmer.liftValuationBound}
- Orthogonal to the false lifts: at every split place off the level, `y` is orthogonal to the forms in the orthogonal complement of `Z` and in the image of `e₀` that the Hecke polynomial at the lift's root kills. {lean New.DescentPair.IsOrthogonalToFalseLifts}
- Weak lifts: a system is a weak lift if, at every Galois element, the characteristic polynomial of its normalised representation has the root `1`. {lean New.Selmer.IsWeakLift}
- Nonzero forms of a system: a system is an isotypic space `x` of forms, and `v` is a nonzero form of `x`. {lean New.Selmer.IsNonzeroIn}
- A type of a lift generator: for every type `c`, the type projection either kills a lift generator or holds it in its range as a nonzero form of some system. {lean New.Selmer.IsLiftGenerator.typeProjection_eq_zero_or_mem_range}
- Base data from a lift setting: for types `c` in lift setting with an auxiliary twist there are base data `B` (below) such that (a) type projections of forms are forms of `B` of base level, that is with no extra level, and (b) `N` times the type projection of a form integral above `ℓ` is integral. {lean New.Selmer.exists_baseLevel}
- Its representations: (c) at each level outside the bad places, every system of `B` of that level has a normalised representation of the type made from `c`, and inertia above the twist's places and their conjugates satisfies `(R g − ψ(g))(R g − 1) = 0`. {lean New.Selmer.exists_baseLevel}
- Through base data from a lift setting, base data: a finite set of places, a space of forms of fixed type at them, and a common multiple of the orders of the stabilisers at the standard level. {lean New.Patching.BaseLevel}
- Its systems at a level `L`: the isotypic spaces that contain a nonzero form of level `L` over the base data; the base systems are its systems at base level. {lean New.Patching.BaseLevel.Eigensystem}
- The diagonal operator: for a function `τ` on systems, the operator on forms that acts on each system `x` by the scalar `ιℓ⁻¹(τ(x))`. {lean New.Patching.BaseLevel.diagOp}
- Integral forms: the forms whose values at all points integral above `ℓ` have coordinates that `ιℓ` sends to `ℓ`-adic integers. {lean New.Patching.BaseLevel.ellIntegralForms}
- Lifts with a twisted lattice: every system containing a nonzero lift generator with no bound on the Selmer length lifts a row (a representation like a main summand) whose twist by `ψ` carries a lattice on which some Galois element acts by a scalar; at a system `x₀` containing `v₀` the Selmer length is at most `sel`. {lean New.Selmer.IsLiftGenerator.exists_isMainSummandLike_hasTwistedLattice}
- The operator at a base system: under those conditions there are a level `L` and eigenvalues `s` with (a) `v_ℓ(N² s(x₀)) ≤` the eigenvalue bound, and (b) for forms `l′`, `y′` of base level with `N l′` integral, `y′` supported on the lifted systems and `y′ = l′` off the base systems that are not weak lifts, `N · N · diagOp(s) y′` is integral. {lean New.Selmer.exists_ellVal_le_and_diagOp_mem_ellIntegralForms}
- Stable spans: the span of the lift generators is stable under the Hecke polynomial operators at split places off the level, and under the type projection for `c`. {lean New.Selmer.span_isLiftGenerator_mem_invtSubmodule}
- The diagonal operator on a type: `diagOp(s′)` after the type projection multiplies a form of a system `x` in that range by `ιℓ⁻¹(s′(x))`. {lean New.Selmer.diagOp_toSmoothForm_typeProjection}
- Killing what is not lifted: if `s′` vanishes at every system that contains a nonzero lift generator, `diagOp(s′)` kills the type component of every form in the span of the lift generators. {lean New.Selmer.diagOp_typeProjection_eq_zero_of_mem_span}
- Agreement at the weak lifts: for `y` orthogonal to the false lifts, if every nonzero system form of type `c` outside a module `M` is a weak lift, the type component of `y` minus its projection to `Z` lies in `M`. {lean New.Selmer.typeProjection_sub_starProjection_mem_of_isOrthogonalToFalseLifts}
- The valuation: `v_ℓ(a) = −log_ℓ |a|` in `[0, ∞]`, normalised by `v_ℓ(ℓ) = 1`: `∞` at `0`, and `0` when `|a| ≥ 1`. {lean New.ellVal}

## Proof
1. The span of the lift generators with no bound is `Z`, since they lie in `Z` and span it. {lean lines 1047-1048}
2. Let `c` be a type of `v₀`; its type projection keeps `v₀ ≠ 0`, so `v₀` is a nonzero form of some system `x₀`. Let `𝓧` be the systems that contain a nonzero lift generator with no bound. {lean lines 1049-1058}
3. The base data `B` for `c`: type projections are base-level forms, `N` times a projection of an integral form is integral, and `x₀` is in `𝓧` and is a base system. {lean lines 1059-1063}
4. The operator at the base system `x₀` gives a level `L` and eigenvalues `s` with properties (a) and (b); its hypothesis holds because every system of `𝓧` lifts a row with a twisted lattice. {lean lines 1064-1067}
5. For `s′` on the systems of level `L`, `G(s′)` is the diagonal operator after the type projection for `c`; the span of the lift generators is stable under the Hecke polynomials and that projection. {lean lines 1068-1077}
6. The map is `N² G(s)`. A lift generator is an eigenvector: the type projection kills it (eigenvalue `0`), or holds it as a form of a system `x` (eigenvalue `N² ιℓ⁻¹(s(x))`). {lean lines 1078-1083}
7. At `v₀` the eigenvalue is `N² ιℓ⁻¹(s(x₀))`; `ιℓ` sends it to `N² s(x₀)`, of valuation at most the eigenvalue bound by (a). {lean lines 1084-1089}
8. For `y` integral and orthogonal to the false lifts, the type component of its projection to `Z` is supported on `𝓧`: `G(s′)` kills it when `s′` vanishes on `𝓧`. {lean lines 1090-1093}
9. That component agrees with the type component of `y` itself at the weak lifts: orthogonality to the false lifts gives `G(s′) y = G(s′)` of the projection when `s′` vanishes at the base systems that are not weak lifts. {lean lines 1094-1104} {ai}
   This is where the false lifts enter: by the agreement lemma, the type components of `y` and of its projection to `Z` can differ only at systems that are not weak lifts, and `s′` vanishes there.
10. So (b) applies with `l′` the type component of `y` and `y′` that of its projection: `N · N · G(s)` of the projection is integral, which is the integrality the lemma states for `N² G(s)`. {lean lines 1105-1110}

## About this proof
This is the operator for one lift generator: a map `G` from forms to their algebraic forms that has every lift generator as an eigenvector, whose eigenvalue at the given generator `v₀`, sent to `ℚ̄_ℓ` by `ιℓ`, has valuation at most `sel + 2t′ ram + #r loc_ℓ + e_ℓ`, and that sends the projection to `Z` of a form integral at `ιℓ` and orthogonal to the false lifts to an integral form. The map is `N²` times a diagonal operator after the type projection of `v₀`'s type: on each system it multiplies by a chosen eigenvalue. Choosing those eigenvalues is the depth, and this proof does not do it: the operator at a base system (7.3.404) chooses them, with the bound at `v₀`'s system and the integrality condition. What this proof adds is the setting: base data for the type, the systems that contain lifts, and the check that the projection to `Z` changes the type component only at systems that are not weak lifts. The next result (7.3.423) combines one such map per basis vector.

## Not opened
- The proof of the operator at a base system (7.3.404), where the Selmer length, the ramification and the local defect enter the bound.
- The proofs of the base data, the stable spans, the agreement at the weak lifts and the two diagonal-operator lemmas.
- The definitions of the type projection, the normalised representation, the Hecke polynomial at the lift's root and the twisted lattice.
