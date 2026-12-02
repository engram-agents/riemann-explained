## What this proof uses
- Standing assumptions: data `D` with `m = D.m` lifts, and `d_T = D.targetDim` the dimension of the space of target forms (the good forms on the hermitian space `Y₀ = D.spaceY 0`). {lean New.Data.exists_chainDeterminant_pos_and_div_chainDeterminant_one_eq} {lean New.Data.targetDim}
- Determinants: for an `m`-fold twist `ϑ` (`1` the trivial one), `Z(ϑ) = D.chainDeterminant ϑ` is the Gram determinant `det(u* u)` of the chain map `u = Θ ϑ` on the target forms, and `Z_j(ϑ) = D.liftDeterminant ϑ j` is that of the `j`-th single lift for the twist `ϑ^j`, restricted to the good forms on the hermitian space `W_j = D.spaceW j`. {lean New.Data.chainDeterminant} {lean New.Data.liftDeterminant}
- The scalar: for an integer `g`, `s(ϑ) = N(ϑ)^(g/2) ∏_{1 ≤ i < j ≤ m} R_{ij}(ϑ)`, a real number, with `N(ϑ) = ϑ.normQ` the norm of the modulus of `ϑ` and `R_{ij}(ϑ) = D.quotientRatio i j ϑ` a product of `t = D.t` ratios of Hecke values of the quotient of the `j`-th and `i`-th untwisted lift characters at `ϑ^(j−i)`. {lean New.Data.TameChar.normQ} {lean New.Data.quotientRatio}
- Positivity (5.4.167, 5.4.164): for every `m`-fold twist `ϑ`, `Z(ϑ)` is a positive real, and so is `Z_j(ϑ)` for `1 ≤ j ≤ m`. {lean New.Data.chainDeterminant_pos} {lean New.Data.liftDeterminant_pos}
- The ratio (5.4.179): some integer `g` has, for every `m`-fold twist `ϑ`, `Z(ϑ)/Z(1) = s(ϑ)^(d_T) · ∏_{1 ≤ j ≤ m} Z_j(ϑ)/Z_j(1)`, with `s(ϑ)` for that `g`. {lean New.Data.exists_div_chainDeterminant_one_eq}
- The conclusion: some integer `g` has, for every `m`-fold twist `ϑ`, `Z(ϑ) > 0` and `Z_j(ϑ) > 0` for `1 ≤ j ≤ m` (positive reals), and `Z(ϑ)/Z(1) = s(ϑ)^(d_T) · ∏_{1 ≤ j ≤ m} Z_j(ϑ)/Z_j(1)`. {lean New.Data.exists_chainDeterminant_pos_and_div_chainDeterminant_one_eq}

## Proof
1. Take `g` from the ratio identity 5.4.179. {lean lines 427-427}
2. For each `ϑ`, the two positivity facts and the ratio identity at `ϑ` are the three parts of the conclusion. {lean lines 428-428}

## About this proof
This collects three facts about an `m`-fold twist `ϑ` under one integer `g`: the Gram determinant of the chain map is positive, so are those of the single lifts, and the ratio `Z(ϑ)/Z(1)` factors into the `d_T`-th power of the scalar `s(ϑ)` and the ratios for the single lifts. Its user is 5.1.23 (`exists_chainDeterminant_one_div_eq`), which inverts the ratio.

## Not opened
- The proofs of 5.4.164, 5.4.167 and 5.4.179.
- The definitions of the data, the target forms, the chain map and the single lifts, the twists and their moduli, and the ratios of Hecke values, beyond the words above.
