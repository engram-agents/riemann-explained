## What this proof uses
- Standing assumptions: data `D` for parameters `P`; a prime `ℓ` with the fixed isomorphism `ιℓ` from `ℂ` to the algebraic closure of `ℚ_ℓ`; a twist `ϑ`, with `ψ` the `ℓ`-adic avatar of `ϑ⁻¹`; a descent pair `O` over the field `E` of the data, of rank `#r` with index set `r`; a group-algebra element `e₀`; a space `Z` of forms; bounds `ram` and `sel` in `[0, ∞]`.
- The hypotheses: `ϑ` is an auxiliary twist for the bad places with ramification at most `ram`; `sel` is finite; `Z` is spanned by lift generators with Selmer length at most `sel`.
- The valuation: `v(x) = −log_ℓ |x|` in `[0, ∞]`, normalised by `v(ℓ) = 1`; it is `∞` at `0` and `0` when `|x| ≥ 1`. {lean New.ellVal}
- The bad places: the places of `E` dividing `ℓ`, `p₀`, `p₁` or the level of the data. {lean New.Selmer.badPlaces}
- Auxiliary twists: the places of the twist's modulus have prime norm, they and their conjugates avoid the bad places, their conjugates are not in the modulus, and none lies above `ℓ`; `ψ` is anticyclotomic of that modulus; the `ℓ`-adic valuations of `ψ(σ) − 1` at some tame generators `σ` sum to at most `ram`. {lean New.Selmer.IsAuxTwist}
- Lift generators, where they live: a lift generator is a form in `Z`. {lean New.Selmer.IsLiftGenerator}
- Their type: the form is in the range of the type projection for a type `c` in lift setting, and that range lies inside the image of `e₀`. {lean New.Selmer.IsLiftGenerator}
- What they lift: the form lifts a system of Hecke eigenvalues with a main summand whose twist by `ψ` has a Selmer group with divisible coefficients of length at most `sel`. {lean New.Selmer.IsLiftGenerator}
- Larger bounds: a lift generator for the bound `sel` is one for every larger bound. {lean New.Selmer.IsLiftGenerator.mono}
- The eigenvalue bound: `sel + 2t′ ram + #r loc_ℓ + e_ℓ`, with `t′` the rank difference of `O`, `loc_ℓ` the local defect bound and `e_ℓ` the error term. {lean New.Selmer.liftValuationBound}
- Preserving Hecke eigenspaces: an operator on `Z` preserves every eigenspace in `Z` of every Hecke polynomial at a split place off the places of `O` and their conjugates. {lean New.Selmer.PreservesHeckeEigenspaces}
- Orthogonal to the false lifts: `y` is orthogonal to the false lifts at every split place `w` off the places of `O` and their conjugates; at `w` these are the forms in the orthogonal complement of `Z` and the image of `e₀` that the Hecke polynomial at the value expected of a lift kills. {lean New.DescentPair.IsOrthogonalToFalseLifts}
- An operator for one generator: with an auxiliary twist as above, let `Z` be spanned by lift generators with no bound, and `v₀ ≠ 0` a lift generator for the finite `sel`; then a linear map `G` from forms to algebraic forms has every lift generator with no bound on its Selmer length as an eigenvector, with eigenvalue at `v₀` of valuation at most the eigenvalue bound. {lean New.Selmer.exists_linearMap_eq_smul_mem_integralForms}
- Its integrality: for `y` integral at `ιℓ` and orthogonal to the false lifts, every form whose algebraic form is `G` of the projection of `y` to `Z` is integral at `ιℓ`. {lean New.Selmer.exists_linearMap_eq_smul_mem_integralForms}
- Integral combinations of diagonal operators: if a set `Good` of operators on `Z` contains every combination of its members with `ℓ`-adically integral coefficients, and the operator diagonal in the basis `b` with eigenvalues `λ_k` lies in `Good` for each `k`, then so does some operator diagonal in `b` with eigenvalues `μ_k`, `|μ_k| ≥ |λ_k(k)|` for all `k` (`ℓ`-adic norms). {lean New.Selmer.exists_diagonal_mem_norm_ge}
- A basis among the generators (Mathlib): a set `s` contains linearly independent vectors, as many as the dimension of its span, that span it. {lean Submodule.exists_fun_fin_finrank_span_eq}
- Eigenvalues of a diagonal operator (Mathlib): they are its diagonal entries. {lean hasEigenvalue_toLin_diagonal_iff}
- Diagonal in a basis of lifts: an operator on `Z` that is diagonal in a basis of Hecke eigenforms lifting some system preserves the eigenspaces of the Hecke polynomials. {lean New.Selmer.preservesHeckeEigenspaces_toLin_diagonal}
- Valuation against norm: if `|y| ≤ |x|`, then `v(x) ≤ v(y)`. {lean New.ellVal_le_ellVal}
- The place of `ιℓ`: the `ℓ`-adic place given by `ιℓ` is `ιℓ` followed by the inclusion of `ℚ̄_ℓ` in `ℂ_ℓ`. {lean New.PadicPlace.ιₚ_ofIso}

## Proof
1. A basis of lifts: choose linearly independent lift generators `b_k` spanning the span of all lift generators; that span is `Z`, since the generators lie in `Z` and span it. {lean lines 1171-1179}
2. `Z` is also spanned by lift generators with no bound on the Selmer length, since a generator for `sel` is one for every larger bound; this is the form the operator for one generator asks for. {lean lines 1180-1181}
3. One operator per basis vector: for each `k`, the operator for one generator, at `v₀ = b_k` (nonzero: the `b_k` are independent), gives `G_k`. Each `b_j` is an eigenvector of `G_k`, with eigenvalue `λ_k(j)`; the lemma bounds only `λ_k(k)`: `v(λ_k(k)) ≤` the eigenvalue bound. {lean lines 1182-1187}
4. Let `Good` be the operators on `Z` taking the projection of each `y` integral at `ιℓ` and orthogonal to the false lifts to a form integral at `ιℓ`. The operator diagonal in `b` with eigenvalues `λ_k` is in `Good`: its algebraic forms agree with `G_k` on the basis, so on `Z`. {lean lines 1188-1197}
5. `Good` contains every combination of its members with `ℓ`-adically integral coefficients, since an integral multiple of an integral form is integral and integral forms add. {lean lines 1198-1205}
6. One operator for every basis vector at once: integral combinations of diagonal operators give `Λ` in `Good`, diagonal in `b`, whose eigenvalue `μ_k` at `b_k` has `|μ_k| ≥ |λ_k(k)|` for every `k`. {lean lines 1206-1208} {ai}
   Why the combination is needed: the operator for one generator bounds its eigenvalue only at its own generator, so no single `G_k` is known to work at every basis vector. An integral combination is at least as good as `G_k` at each `b_k`, and stays in `Good`.
7. `Λ` has the three properties: it preserves the Hecke eigenspaces, being diagonal in a basis of lifts; each eigenvalue is some `μ_k`, and `v(μ_k) ≤ v(λ_k(k))`, which is at most the eigenvalue bound; and it lies in `Good`. {lean lines 1209-1215}

## About this proof
This is the bound for denominators: one operator `Λ` on the space `Z` spanned by lifts, whose eigenvalues have `ℓ`-adic valuation at most `sel + 2t′ ram + #r loc_ℓ + e_ℓ`, which preserves the Hecke eigenspaces, and which takes the projection to `Z` of every form integral at `ιℓ` and orthogonal to the false lifts to a form integral at `ιℓ`. The proof only assembles. The work for one lift is the operator for one generator (7.3.420), which this proof does not open; here a basis of lifts is chosen, one such operator is taken for each basis vector, and an integral combination (7.3.333) gives a single operator that is as good as each of them at its own vector. The bound is the one of 7.3.420, unchanged. The next result (7.3.425) multiplies `Λ` by the chosen group order so that pairings with integral forms become integral too, and 7.3.426 states that as the clearing bound.

## Not opened
- The proof of the operator for one generator (7.3.420), where the Selmer length, the ramification and the local defect enter the bound.
- The proof of the combination lemma for diagonal operators (7.3.333).
- The definitions of the type projection and of a lift setting, the main summand, the false lifts at a place, and the Hecke polynomial at the value expected of a lift.
- What the algebraic form of a form is: the operator for one generator maps forms to their algebraic forms, and this reading uses algebraic forms only through that operator's integrality clause above.
