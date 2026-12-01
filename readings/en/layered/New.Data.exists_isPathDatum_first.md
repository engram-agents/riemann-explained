## What this proof uses
- Standing assumptions: data `D` with its number `m = D.m` of lifts; the chain of hermitian spaces `Y_j`; `Ỹ^m_0` and `Ỹ^0_0`, the latter the orthogonal sum of `Y₀` and a line; the first path of the grid of spaces, with its edges. {lean New.Data.exists_isPathDatum_first} {lean New.Data.spaceY}
- The conclusion (5.5.316): there are functions `Ψ_ϑ`, one for each `m`-fold twist `ϑ`, of tuples of matrices modulo the grid modulus of `ϑ`, each a path datum on the first path with bound `c_ϑ^{2m}`, `c_ϑ` the edge-matrix count bound; and the objects of the next line. {lean New.Data.exists_isPathDatum_first}
- The point and the map: a real point `g` of `U(Ỹ^0_0)`, a constant `α` and a linear map `r` from the forms of level `𝔟` on `Ỹ^m_0` onto those on `Y₀` of level `J_M`, with the identity below. {lean New.Data.exists_isPathDatum_first}
- The identity: for every `ϑ`, every conjugate form `y′` on `Y_m` and every form `φ` of level `𝔟` on `Ỹ^m_0`, `∫ y′ · L_ϑ(r φ) = α · I(Ψ; g)(ϑ, y′, φ)` over the quotient of `Y_m`, with `L_ϑ` the chain of theta lifts up to `m` and `I` the grid period (two lines down). {lean New.Data.lowerChainUpTo} {lean New.Data.gridPeriod}
- Path data: `Ψ` is a path datum for the edges `w` with bound `c` when it depends only on the matrices at `w`, is fixed by admissible families at the nodes up to the product of the edge characters, vanishes unless the matrices of its vertical edges have left inverses, and takes sums of at most `c` roots of unity as values. {lean New.Data.IsPathDatum}
- The grid period: `I(Ψ; g)(ϑ, y′, φ)` is the sum over the tuples `S` on the path of `Ψ_ϑ(S)` times the diagonal period at `g` of the images of `y′` and `φ` under the transposed lifts with the matrices of `S` along the two halves of the path. {lean New.Data.gridPeriod} {lean New.Data.diagonalPeriodForm}
- Restriction maps: `r` is one at `g` when every form on `Y₀` of level `π_M Q`, for `Q` the modulus of some `m`-fold twist, has the same pairing with `r φ` as with `h ↦ (Θ^♭ φ)(h g)` on `U(Y₀)`, for every `φ` of level `𝔟`. {lean New.Data.IsFlatRestriction}
- Path data and the period (5.5.315): there are path data `Ψ_ϑ` as in the conclusion and a constant `α` such that, for every real point `g` and every restriction map `r` at `g`, the identity holds for every `ϑ`, `y′` and `φ`. {lean New.Data.exists_isPathDatum_integral_eq}
- A restriction map onto (5.5.313): there are a real point `g` and a restriction map `r` at `g` onto the forms on `Y₀` of level `J_M`. {lean New.Data.exists_isFlatRestriction_range_eq_top}

## Proof
1. Path data and the period (5.5.315) give path data `Ψ` and `α`, with the identity for every restriction map at every real point. {lean lines 456-456}
2. A restriction map onto (5.5.313) gives `g` and a restriction map `r` at `g` that is onto. {lean lines 457-457}
3. The identity of step 1 at this `g` and `r` is the claim. {lean lines 458-458}

## About this proof
This packages the period identity of the first path of the grid: pairing a conjugate form on `Y_m` with the chain of theta lifts of `r φ` gives a fixed multiple `α` of the grid period built from path data. The work is in the two lemmas. The identity holds for every restriction map at every real point (5.5.315), with `Ψ` and `α` chosen before `g` and `r`; and some real point carries a restriction map that is onto (5.5.313). Its user is the period identity along the last path (5.5.375).

## Not opened
- The proofs of 5.5.313 and 5.5.315.
- The definitions of the grid of spaces, its paths and nodes, admissible families, the edge characters, the theta lifts, the diagonal period, the levels `𝔟` and `J_M`, and `Θ^♭`, beyond the words above.
