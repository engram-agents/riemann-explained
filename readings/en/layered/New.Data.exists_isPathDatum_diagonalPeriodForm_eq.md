## What this proof uses
- Standing assumptions: data `D` with its number `m = D.m` of lifts and its `m`-fold twists `ϑ`; the two grids of spaces, with `Y_m = Y^0_m` in the grid of the `Y` and `Ỹ^m_0` in that of the `Ỹ`; the first path (5.5.17), down the first column of both grids, whose edges run from `(z, 0, i)` to `(z, 0, i + 1)` for `i < m`. {lean New.Data.exists_isPathDatum_diagonalPeriodForm_eq} {lean New.TwoGridPath.first} {lean New.Data.GridForm}
- Path data (5.5.122): a function `Ψ` of tuples of matrices is a path datum for the edges `w` with bound `K` when it depends only on the matrices at `w`, is fixed by admissible node families up to the product of the edge characters, vanishes unless the matrices of its vertical edges have left inverses, and takes sums of at most `K` roots of unity as values. {lean New.Data.IsPathDatum}
- The count bound (5.5.117): `c_ϑ` is the order of the residue ring modulo `𝔪`, the modulus of `ϑ`, to the power `(2 n_m)²`, with `2 n_m` a bound for the ranks of the nodes with indices at most `m`; it bounds the number of matrices of an edge between such nodes. {lean New.Data.edgeMatrixCountBound} {lean New.Data.gridModulus}
- Transposed chains (5.5.98): the composite of the transposed lifts at a twist down the first column of a grid, from `(0, m)` to `(0, 0)`, takes conjugate forms on `Y_m` to `Y^0_0` and forms on `Ỹ^m_0` to `Ỹ^0_0`. {lean New.Data.transposedChain} {lean New.Data.pointTransposedLift}
- The diagonal period (5.5.146): at the node `(0, 0)` it is the period, along `U(Y^0_0) → U(Ỹ^0_0)`, of a conjugate form on `Y^0_0` and a form on `Ỹ^0_0` translated by a real point `g` of `U(Ỹ^0_0)`. {lean New.Data.diagonalPeriodForm}
- The grid period (5.5.148): `I(Ψ; g)(ϑ, y′, φ)` is the sum over the tuples `S` on the path of `Ψ_ϑ(S)` times the diagonal period at `g` of the images of `y′` and `φ` along the two halves of the path with the matrices of `S`. {lean New.Data.gridPeriod}
- The first path datum (5.5.199): `Ψ⁰_ϑ` is the sum, over the coset families, of the translates of the indicator `Ψ¹`, each weighted by the characters of the edges of the first path. {lean New.Data.firstPathDatum} {lean New.Data.firstPointDatum}
- It is a path datum (5.5.202): `Ψ⁰_ϑ` is a path datum on the first path with bound `c_ϑ^{2m}`. {lean New.Data.isPathDatum_firstPathDatum}
- The period down the first column (5.5.205): there is a constant `C` such that for every `ϑ`, real point `g` of `U(Ỹ^0_0)`, conjugate form `y′` on `Y_m` and form `φ` on `Ỹ^m_0`, the diagonal period at `g` of `y′` moved down at `ϑ` and of `φ` moved down at the trivial twist is `C · I(Ψ⁰; g)(ϑ, y′, φ)`. {lean New.Data.exists_diagonalPeriodForm_transposedChain_eq}

## Proof
1. By 5.5.205, take the constant `C`: for every `ϑ`, `g`, `y′` and `φ`, the diagonal period at `g` of the moved-down `y′` and `φ` is `C · I(Ψ⁰; g)(ϑ, y′, φ)`. {lean lines 803-803}
2. Take `Ψ = Ψ⁰`. For each `ϑ`, `Ψ⁰_ϑ` is a path datum on the first path with bound `c_ϑ^{2m}` by 5.5.202, and the identity is that of step 1. {lean lines 804-804}

## About this proof
This lemma forgets which path datum was built. Lemma 5.5.205 proves the identity for the explicit `Ψ⁰`, the weighted sum of the translates of the indicator `Ψ¹`; here only its two properties remain: it is a path datum on the first path with bound `c_ϑ^{2m}`, and one constant `C` serves every twist. Its user 5.5.315 takes the constant and the path data from it and uses both properties.

## Not opened
- The proofs of 5.5.202 and 5.5.205.
- The definitions of the grids of spaces and their nodes, the twists and their modulus, the coset families, admissible families, the edge characters, the transposed lifts, the indicator `Ψ¹` and the diagonal period, beyond the words above.
