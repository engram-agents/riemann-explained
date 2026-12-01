## What this proof uses
- Standing assumptions: data `D` with its number `m = D.m` of lifts; the hermitian space `Y₀` and `Ỹ^0_0`, the orthogonal sum of `Y₀` and a line; the definite space `Ỹ^m_0`; `π_M = D.piM` and the level `𝔟 = π_M^(D.natB)`. {lean New.Data.exists_isFlatRestriction_range_eq_top} {lean New.Data.spaceY}
- Forms: `J_M` is the level consisting of the finite integral points congruent to `1` modulo every prime divisor of `π_M`; the forms on `Y₀` of this level form a finite-dimensional space with the Petersson inner product. `Θ^♭` is the composite of transposed theta lifts `D.transposedChain 1 true 0`. {lean New.Data.principalForms} {lean New.Space.petersson} {lean New.Data.transposedChain}
- The period: for a form `y` on `Y₀`, a form `φ` of level `𝔟` on `Ỹ^m_0` and a real point `g` of `U(Ỹ^0_0)`, the diagonal period at `g` of the conjugate of `y` and `Θ^♭ φ` is the integral of `conj(y(h)) · (Θ^♭ φ)(h g)` over `U(Y₀)`. A twist enters it only through a scalar to the power `0`, so it is the same for every twist. {lean New.Data.diagonalPeriodForm} {lean New.conjForm} {lean New.Data.gridKernel_zero_true_eq_star}
- Restriction maps: `r` is one at `g` when every form on `Y₀` of level `π_M Q`, for `Q` the modulus of some `m`-fold twist, has the same pairing with `r φ` as with `h ↦ (Θ^♭ φ)(h g)` on `U(Y₀)`, for every `φ` of level `𝔟`. {lean New.Data.IsFlatRestriction}
- Every form is reached (5.5.310): some real point `g₀` of `U(Ỹ^0_0)` has, for every nonzero form `y` on `Y₀` of level `J_M`, a form `φ` of level `𝔟` on `Ỹ^m_0` whose diagonal period with `y` at `g₀` is not `0`. {lean New.Data.exists_forall_diagonalPeriodForm_ne_zero}
- Restriction maps exist (5.5.312): at every real point `g` of `U(Ỹ^0_0)` some linear map `r` from the forms of level `𝔟` on `Ỹ^m_0` to those on `Y₀` of level `J_M` is a restriction map at `g`. {lean New.Data.exists_isFlatRestriction}
- Levels: the level of the trivial twist is contained in the chosen level (that of `J_M`), so a form of level `J_M` has the level `𝔪₀ = π_M Q₀` of the trivial twist, `Q₀` its modulus, and the larger level gives the smaller space of forms. {lean New.Data.levelY_le_chosenLevel} {lean New.levelSpace_anti}
- The conclusion: there are a real point `g` of `U(Ỹ^0_0)` and a restriction map `r` at `g` from the forms of level `𝔟` on `Ỹ^m_0` onto the forms on `Y₀` of level `J_M`. {lean New.Data.exists_isFlatRestriction_range_eq_top}

## Proof
1. Take `g` from "every form is reached" and a restriction map `r` at `g` from 5.5.312. {lean lines 356-357}
2. The space of forms of level `J_M` is finite-dimensional, so `r` is onto when no nonzero `y` is orthogonal to its range. If `y ≠ 0` is, 5.5.310 gives `φ` with a nonzero period, while `⟨y, r φ⟩ = 0`. {lean lines 358-363}
3. `y` has the level of the trivial twist, so the restriction property with that twist gives `⟨y, r φ⟩` equal to that period, which is not `0`: a contradiction. {lean lines 364-369}

## About this proof
This shows that a restriction map can be chosen onto: some real point `g` of `U(Ỹ^0_0)` carries a restriction map from the forms of level `𝔟` on `Ỹ^m_0` onto the forms on `Y₀` of level `J_M`. Restriction maps exist at every real point; at the point where every form is reached, a nonzero form orthogonal to the range would have a pairing with some `r φ` that is both nonzero (by the restriction property with the trivial twist) and zero (by orthogonality). Its user is 5.5.316 (`exists_isPathDatum_first`).

## Not opened
- The proofs of 5.5.310 and 5.5.312.
- The definitions of the grid spaces, the level `𝔟`, `m`-fold twists and their levels, the transposed lifts and the Petersson product, beyond the words above.
