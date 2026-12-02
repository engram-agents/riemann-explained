## What this proof uses
- Standing assumptions: data `D` with `m = D.m` lifts; the hermitian space `Y₀ = D.spaceY 0`, and `Ỹ^0_0` its orthogonal sum with a line of sign `+1`. {lean New.Data.exists_forall_diagonalPeriodForm_ne_zero} {lean New.Data.spaceY}
- Principal forms (`principalForms`): the forms on `Y₀` of type `D.paramW` fixed by the level `J_M` of the finite integral points congruent to `1` modulo every chosen place above the two level primes. {lean New.Data.principalForms}
- Forms of level `𝔟` (`gridLevelForms`): `D.gridLevelForms i`, for a node `i`, are the forms on `Ỹ^i_0` of the principal level of `𝔟 = π_M^{D.natB}`, with `π_M = D.piM`. {lean New.Data.gridLevelForms}
- The descending chain (`transposedChain`): `Θ^♭ = D.transposedChain 1 true 0`, for the trivial twist `1`, is the composite of the transposed theta lifts from `Ỹ^m_0` down to `Ỹ^0_0`, each with the point datum (the indicator of the inclusion matrix) and multiplied by the group order at its target node. {lean New.Data.transposedChain} {lean New.Data.pointTransposedLift}
- Conjugate forms (`conjForm`): complex conjugation `y ↦ ȳ`, a conjugate-linear map onto the forms of the conjugate kernel. {lean New.conjForm}
- The diagonal period (`diagonalPeriodForm`): for the trivial twist and the first node, the period of `ȳ` and a form `F` on `Ỹ^0_0` at a real point `g` of `U(Ỹ^0_0)` is the integral over `U(Y₀)`, modulo its rational points, of `ȳ(h) F((h ⊕ 1) g)`. {lean New.Data.diagonalPeriodForm} {lean New.Space.periodPairing}
- Petersson products (`petersson`): `⟨f, f′⟩` is the integral of `conj(f) f′` over the quotient. {lean New.Space.petersson}
- The signs at the first node (`gridSigns_true_zero`): the signs of `Ỹ^0_0` are those of `Y₀`, with `+1` on the added line. {lean New.Data.gridSigns_true_zero}
- The conjugate kernel (`gridKernel_zero_true_eq_star`): the kernel of the conjugate forms at the first node is the complex conjugate of the kernel of the forms on `Y₀`. {lean New.Data.gridKernel_zero_true_eq_star}
- Onto (5.5.309, `gridLevelForms_eq_map_transposedChain`): `Θ^♭` maps the forms of level `𝔟` on `Ỹ^m_0` onto those on `Ỹ^0_0`. {lean New.Data.gridLevelForms_eq_map_transposedChain}
- No orthogonal form (5.5.169, `exists_eq_zero_of_orthogonal_gridLevelForms`): some real point `g₀` of `U(Ỹ^0_0)` has the property that a principal form `y` on `Y₀` that is Petersson orthogonal to `h ↦ F((h ⊕ 1) g₀)` for every form `F` of level `𝔟` on `Ỹ^0_0` is `0`. {lean New.Data.exists_eq_zero_of_orthogonal_gridLevelForms}
- The conclusion: some real point `g₀` of `U(Ỹ^0_0)` has, for every nonzero principal form `y` on `Y₀`, a form `φ` of level `𝔟` on `Ỹ^m_0` whose image `Θ^♭ φ` has a nonzero diagonal period with `ȳ` at `g₀`. {lean New.Data.exists_forall_diagonalPeriodForm_ne_zero}

## Proof
1. No orthogonal form gives `g₀`; take it, and a nonzero principal form `y` on `Y₀`. {lean lines 303-305}
2. Suppose every `φ` of level `𝔟` on `Ỹ^m_0` gives the period `0`. By no orthogonal form, it is enough to show that `y` is orthogonal to `h ↦ F((h ⊕ 1) g₀)` for every `F` of level `𝔟` on `Ỹ^0_0`, as that forces `y = 0`, against its choice. {lean lines 306-307}
3. By onto, each such `F` is `Θ^♭ φ` for some `φ` of level `𝔟` on `Ỹ^m_0`. {lean lines 308-308}
4. The Petersson product of `y` with `h ↦ F((h ⊕ 1) g₀)` is, by the definitions, the diagonal period of `ȳ` and `F` at `g₀`. {lean lines 309-316}
5. For `F = Θ^♭ φ` this period is `0` by the supposition, so `y` is orthogonal to every such function, as step 2 needs. {lean lines 317-317}

## About this proof
This shows that every nonzero principal form on `Y₀` is seen by some form of level `𝔟` at the top of the chain. Some real point `g₀` of `U(Ỹ^0_0)` works for all of them: for each nonzero principal form `y`, some form `φ` of level `𝔟` on `Ỹ^m_0` gives, after the descending chain `Θ^♭` of transposed theta lifts, a nonzero diagonal period with the conjugate `ȳ` at `g₀`. The point `g₀` and the vanishing of orthogonal forms come from 5.5.169, the chain is onto the forms of level `𝔟` by 5.5.309, and the period is the Petersson product of `y` with the restriction of `Θ^♭ φ` translated by `g₀`. Its user is 5.5.313 (`exists_isFlatRestriction_range_eq_top`).

## Not opened
- The proofs of 5.5.169, 5.5.309 and the two facts about the first node.
- The definitions of the grid spaces and their forms and kernels, the levels `J_M` and `𝔟`, the transposed theta lifts, the quotients by rational points and their measures, and `periodPairing`, beyond the words above.
