## What this proof uses
- Standing assumptions: data `D` with its number `m = D.m` of lifts; the chain of hermitian spaces `Y_j`; `Ỹ^m_0` and `Ỹ^0_0`, the latter the orthogonal sum of `Y₀` and a line; the first path of the grid of spaces, with its edges. {lean New.Data.exists_isPathDatum_integral_eq} {lean New.Data.spaceY}
- Path data: `Ψ` is a path datum for the edges `w` with bound `c` when it depends only on the matrices at `w`, is fixed by admissible families at the nodes up to the product of the edge characters, vanishes unless the matrices of its vertical edges have left inverses, and takes sums of at most `c` roots of unity as values. {lean New.Data.IsPathDatum}
- The grid period (5.5.148): `I(Ψ; g)(ϑ, y′, φ)` is the sum over the tuples `S` on the path of `Ψ_ϑ(S)` times the diagonal period at `g` of the images of `y′` and `φ` under the transposed lifts with the matrices of `S` along the two halves of the path. {lean New.Data.gridPeriod} {lean New.Data.diagonalPeriodForm}
- Restriction maps (5.5.311): `r` is one at a real point `g` of `U(Ỹ^0_0)` when every form on `Y₀` of level `π_M Q`, for `Q` the modulus of some `m`-fold twist, has the same pairing with `r φ` as with `h ↦ (Θ^♭ φ)(h g)` on `U(Y₀)`, for every `φ` of level `𝔟`. {lean New.Data.IsFlatRestriction}
- Pairing with a restriction (5.5.314): if `r` is a restriction map at `g`, then `∫ y′ · L_ϑ(r φ)` over the quotient of `Y_m`, with `L_ϑ` the chain of theta lifts up to `m`, is the diagonal period at `g` of `y′` moved down to `Y₀` by the transposed lifts at `ϑ` and of `Θ^♭ φ`. {lean New.Data.IsFlatRestriction.integral_lowerChainUpTo} {lean New.Data.lowerChainUpTo}
- The period on the first path (5.5.206): there are a constant `C` and path data `Ψ_ϑ` on the first path with bound `c_ϑ^{2m}` such that, for every `g`, `ϑ`, `y′` and every form `φ` on `Ỹ^m_0`, that diagonal period equals `C · I(Ψ; g)(ϑ, y′, φ)`. {lean New.Data.exists_isPathDatum_diagonalPeriodForm_eq}

## Proof
1. The period on the first path (5.5.206) gives the constant, here `α`, and the path data `Ψ_ϑ`; it does not involve `r`, so they are chosen before `g` and `r`. {lean lines 431-431}
2. Let `r` be a restriction map at `g`. By 5.5.314, `∫ y′ · L_ϑ(r φ)` is the diagonal period at `g`, and as `φ` of level `𝔟` is a form on `Ỹ^m_0`, 5.5.206 makes it `α · I(Ψ; g)(ϑ, y′, φ)`. {lean lines 432-433}

## About this proof
This joins two identities for the first path of the grid. Pairing a conjugate form `y′` on `Y_m` with the chain of theta lifts of `r φ` gives the diagonal period at `g` (5.5.314), and that period is a fixed multiple `α` of the grid period built from path data (5.5.206). As `α` and `Ψ` come from 5.5.206, which knows nothing of `r`, one choice serves every restriction map at every real point. Its user 5.5.316 applies it at a point that carries a restriction map onto the forms on `Y₀` of level `J_M`.

## Not opened
- The proofs of 5.5.206 and 5.5.314.
- The definitions of the grid of spaces, its paths and nodes, admissible families, the edge characters, the theta lifts and their transposes, the diagonal period, the levels `𝔟` and `π_M Q`, and `Θ^♭`, beyond the words above.
