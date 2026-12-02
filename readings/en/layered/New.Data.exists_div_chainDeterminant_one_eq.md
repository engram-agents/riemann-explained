## What this proof uses
- Standing assumptions: data `D` with `m = D.m` lifts, and `d_T = D.targetDim` the dimension of the space of target forms. {lean New.Data.exists_div_chainDeterminant_one_eq} {lean New.Data.targetDim}
- Determinants: for an `m`-fold twist `ϑ` (`1` the trivial one), `Z(ϑ) = D.chainDeterminant ϑ` is the Gram determinant `det(u* u)` of the chain map `u` on the target forms, and `Z_j(ϑ) = D.liftDeterminant ϑ j` is that of the `j`-th single lift for the twist `ϑ^j`, restricted to the good forms in its domain. {lean New.Data.chainDeterminant} {lean New.Data.liftDeterminant}
- The scalar: for an integer `g`, `s(ϑ) = N(ϑ)^(g/2) ∏_{1 ≤ i < j ≤ m} R_{ij}(ϑ)`, a real number, with `N(ϑ) = ϑ.normQ` the norm of the modulus of `ϑ` and `R_{ij}(ϑ) = D.quotientRatio i j ϑ` a product of `t = D.t` ratios of Hecke values of the quotient of the `j`-th and `i`-th untwisted lift characters at `ϑ^(j−i)`. {lean New.Data.TameChar.normQ} {lean New.Data.quotientRatio}
- The determinant formula (5.4.178): some real `C > 0` and integer `g` have, for every `m`-fold twist `ϑ`, `Z(ϑ) = (C s(ϑ))^(d_T) · ∏_{1 ≤ j ≤ m} Z_j(ϑ)`, with `s(ϑ)` for that `g`. {lean New.Data.exists_chainDeterminant_eq_pow_mul_prod_liftDeterminant}
- The trivial twist (5.1.4, 5.4.174): its modulus is empty, so `N(1) = 1`, and `∏_{1 ≤ i < j ≤ m} R_{ij}(1) = 1`. {lean New.Data.toAutChar_one_and_toTwist_one_and_Q_one} {lean New.Data.prod_quotientRatio_one}
- The conclusion: some integer `g` has, for every `m`-fold twist `ϑ`, `Z(ϑ)/Z(1) = s(ϑ)^(d_T) · ∏_{1 ≤ j ≤ m} (Z_j(ϑ)/Z_j(1))`. {lean New.Data.exists_div_chainDeterminant_one_eq}

## Proof
1. Take `C > 0` and `g` from the determinant formula, and fix an `m`-fold twist `ϑ`; the same `g` serves. {lean lines 402-403}
2. At the trivial twist `N(1) = 1` and the product of the `R_{ij}(1)` is `1`, so `s(1) = 1` and `Z(1) = C^(d_T) · ∏_{1 ≤ j ≤ m} Z_j(1)`. {lean lines 404-406}
3. Divide the formula at `ϑ` by this: `C^(d_T)` cancels, as `C > 0`, and the quotient of the products is the product of the quotients `Z_j(ϑ)/Z_j(1)`. {lean lines 407-408}

## About this proof
This turns the determinant formula 5.4.178, which carries an unknown constant `C > 0`, into a formula for the ratio `Z(ϑ)/Z(1)` without the constant `C`: at the trivial twist the scalar `s` is `1`, so dividing by the formula at `1` removes `C^(d_T)`. Its user is 5.4.180 (`exists_chainDeterminant_pos_and_div_chainDeterminant_one_eq`).

## Not opened
- The proofs of 5.4.178, 5.4.174 and 5.1.4.
- The definitions of the data, the target forms, the chain map and the single lifts, the twists and their moduli, and the ratios of Hecke values, beyond the words above.
