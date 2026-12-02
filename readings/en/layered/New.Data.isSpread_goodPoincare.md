## What this proof uses
- Standing assumptions: parameters `P` and admissible data `D` for them; `b` is the weight at the `b`-places; the finite group `Ḡ` acts on the forms on `Y₀` (the forms of principal level); `e₀` is the projector onto the target forms (the good forms), whose dimension is `d_T`.
- The source and the map: the source is the space of source forms, of dimension `D_X`; `Π` is the unscaled Poincaré map from the source forms to the forms on `Y₀`. Write `ε₀ = 1/(8 b²)`.
- Spreading: maps `B_s : V → W`, one for each `s`, spread with excess `η` if, for every subspace `F` of `W`, with `α = dim F / dim W` (and `α = 0` when `dim W = 0`), there is an `s` with `dim B_s⁻¹(F) ≤ ((1 + α)/2 + η) · dim V`. Order: ∀ F, then ∃ s. {lean New.IsSpread}
- The good translates: for `s` in `Ḡ`, the map from all source forms to the target forms that is `#Ḡ · e₀ s Π`: first `Π`, then the translation by `s`, then `e₀`. {lean New.Data.goodPoincare}
- The scaled map `P`: `Π` times a positive number (the inverse square root of a volume times a covolume), read in coordinates of the source in which the source is the standard space `ℂ^(classes × Bessel coordinates)`, with its standard inner product. {lean New.Data.scaledPoincare} {lean New.Data.poincareScale_pos}
- Near isometry: a map `A : S → T` of finite-dimensional inner product spaces is a near isometry with error `ε` if, for every subspace `U` of `S`, `‖A pr_U‖² ≥ dim U − ε dim S`, where `‖·‖` is the Hilbert–Schmidt norm and `pr_U` the orthogonal projection onto `U`. Order: ∀ U. {lean New.IsNearIsometry}
- One translate: let a finite group `Γ` act on a finite-dimensional inner product space `T` by `ρ`, preserving the inner product; let `pr₀` be an orthogonal projection of `T` that commutes with every `ρ(s)`; let `B : S → T` be linear, `S` a finite-dimensional inner product space; let `ε ≥ 0`. {lean New.isSpread_of_second_moment}
- Its conclusion: for these `Γ`, `ρ`, `pr₀`, `B` and `ε`, if `pr₀ B` is a near isometry with error `ε`, and `dim(range pr₀) · Σ_{s ∈ Γ} ‖B* ρ(s) B‖² ≤ #Γ · (1 + ε) · (dim S)²`, then the maps `s ↦ pr₀ ρ(s) B`, into the range of `pr₀`, spread with excess `3ε/2`. {lean New.isSpread_of_second_moment}
- Good forms: `e₀ P` is a near isometry with error `5 b⁻⁴`. {lean New.Data.isNearIsometry_e₀_comp_scaledPoincare}
- The second moment: `d_T · Σ_{s ∈ Ḡ} ‖P* s P‖² ≤ #Ḡ · (1 + 9 b⁻⁴) · D_X²`. {lean New.Data.targetDim_mul_sum_hilbertSchmidtNorm_sq_le}
- `e₀` is a central idempotent of the group algebra of `Ḡ` (an idempotent whose coefficients form a class function); in a representation that preserves an inner product, such an element acts as an orthogonal projection. {lean New.Data.isCentralProj_e₀} {lean New.IsCentralProj.isSymmetricProjection}
- The size of the scales: for real `F` and `G` with log bounds from the data, `|F| ≤ exp l` and `exp l' ≤ G`, and `l < l'` (proved by an automatic search over the data's scale inequalities): `F ≤ G`. Used here for `5 b⁻⁴ ≤ ε₀` and for `9 b⁻⁴ ≤ ε₀`. {lean New.Data.le_of_hasLogBound}
- Same preimage: for `s` in `Ḡ` and a space `F` of target forms, the preimage of `F` under `e₀ s P` is the preimage of `F` under the good translate `#Ḡ · e₀ s Π`, read in the coordinates of the source: the two maps differ only by nonzero factors. {lean New.Data.comap_scaledPoincare_eq_comap_goodPoincare}
- The coordinate space has dimension `D_X`. {lean New.Filling.finrank_source_eq_sourceDim}

## Proof
1. The action `ρ` of `Ḡ` on the forms on `Y₀` preserves the inner product, and the action of `e₀` commutes with every `ρ(s)`, because `e₀` is central in the group algebra. {lean lines 340-345}
2. `e₀ P` is a near isometry with error `5 b⁻⁴`, hence with the larger error `ε₀`: a near isometry with some error is one with any larger error, and `5 b⁻⁴ ≤ ε₀` by the size of `b`. {lean lines 347-348}
3. The second moment gives `d_T · Σ_s ‖P* s P‖² ≤ #Ḡ · (1 + 9 b⁻⁴) · D_X²`, and `9 b⁻⁴ ≤ ε₀` by the size of `b`, so the bound holds with `1 + ε₀` in place of `1 + 9 b⁻⁴`, with `D_X` the dimension of the coordinate space. This is the second hypothesis of the one-translate lemma. {lean lines 349-356}
4. Take a space `F` of target forms and its share `α`. The one-translate lemma, with `Γ = Ḡ`, `pr₀` the action of `e₀`, `B = P`, `ε = ε₀`, and steps 2 and 3, gives an `s` with `dim (e₀ s P)⁻¹(F) ≤ ((1 + α)/2 + 3ε₀/2) · D_X`. {lean lines 358-361}
   1. The action of `e₀` is an orthogonal projection, by step 1 and the central idempotent fact.
5. The preimage of `F` under `e₀ s P` is the preimage under the good translate, read in coordinates, and a change of coordinates does not change dimensions. So the good translates spread with excess `3ε₀/2 = 3/(16 b²)`: the bound is `(1 + α + 3ε₀)/2 · D_X`. {lean lines 362-364}

## About this proof
The spreading theorem says that, for every space `F` of target forms with share `α` of the dimension `d_T` of the target, one of the translates `#Ḡ · e₀ s Π` of the Poincaré map has a preimage of `F` of dimension at most about `(1 + α)/2` times the dimension `D_X` of the source: the excess is `3/(16 b²)`. Read the other way, that translate has rank at least about `(1 − α)/2 · D_X` modulo `F`, so a small `F` misses most of its image. The proof is an application of a general lemma on one translate: if the projected map is almost an isometry, and the translates are nearly orthogonal in mean square (the second moment is near its least possible value), then some translate spreads. The two inputs are proved elsewhere for the scaled Poincaré map: the near isometry with error `5 b⁻⁴`, and the second moment with error `9 b⁻⁴`. This proof checks that both errors are below `1/(8 b²)`, that `e₀` acts as an orthogonal projection commuting with the group, and that scaling and coordinates do not change preimages. The map here is the unscaled one, from ALL source forms; Theorem B and the main inequality use the ramified source forms.

## Not opened
- The proofs of the near isometry (the good forms, with the bad types rare) and of the second moment (unfolding, and the bound for the dimension of the target).
- The proof of the one-translate lemma (Cauchy–Schwarz on the Hilbert–Schmidt vectors).
- Which scale inequalities the automatic search uses for `5 b⁻⁴ ≤ 1/(8 b²)` and `9 b⁻⁴ ≤ 1/(8 b²)`.
- What makes a form good, and the definition of the good translates through the projector's translate.
