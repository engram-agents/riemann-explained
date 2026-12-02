## What this proof uses
- Standing assumptions: data `D` with `m = D.m` lifts, and `d_T = D.targetDim` the dimension of the space of target forms (the good forms on the hermitian space `Y₀ = D.spaceY 0`). {lean New.Data.exists_chainDeterminant_one_div_eq} {lean New.Data.targetDim}
- Determinants: for an `m`-fold twist `ϑ` (`1` the trivial one), `Z(ϑ) = D.chainDeterminant ϑ` is the Gram determinant `det(u* u)` of the chain map `u = Θ ϑ` on the target forms, and `Z_j(ϑ) = D.liftDeterminant ϑ j` is that of the `j`-th single lift for the twist `ϑ^j`, restricted to the good forms on the hermitian space `W_j = D.spaceW j`. {lean New.Data.chainDeterminant} {lean New.Data.liftDeterminant}
- The scalar: for an integer `g`, `s(ϑ) = N(ϑ)^(g/2) ∏_{1 ≤ i < j ≤ m} R_{ij}(ϑ)`, a real number, with `N(ϑ) = ϑ.normQ` the norm of the modulus of `ϑ` and `R_{ij}(ϑ) = D.quotientRatio i j ϑ` a product of `t = D.t` ratios of Hecke values of the quotient of the `j`-th and `i`-th untwisted lift characters at `ϑ^(j−i)`. {lean New.Data.TameChar.normQ} {lean New.Data.quotientRatio}
- The factorisation (5.4.180): some integer `g` has, for every `m`-fold twist `ϑ`, `Z(ϑ) > 0` and `Z_j(ϑ) > 0` for `1 ≤ j ≤ m` (positive reals), and `Z(ϑ)/Z(1) = s(ϑ)^(d_T) · ∏_{1 ≤ j ≤ m} Z_j(ϑ)/Z_j(1)`, with `s(ϑ)` for that `g`. {lean New.Data.exists_chainDeterminant_pos_and_div_chainDeterminant_one_eq}
- The conclusion: some integer `g` has, for every `m`-fold twist `ϑ`, `Z(1)/Z(ϑ) = (s(ϑ)⁻¹)^(d_T) · ∏_{1 ≤ j ≤ m} Z_j(1)/Z_j(ϑ)`. {lean New.Data.exists_chainDeterminant_one_div_eq}

## Proof
1. Take `g` from the factorisation, and fix an `m`-fold twist `ϑ`. Of the factorisation at `ϑ`, only the identity for `Z(ϑ)/Z(1)` is used. {lean lines 168-170}
2. Invert both sides: `Z(1)/Z(ϑ)` is the inverse of `Z(ϑ)/Z(1)`, the inverse of `s(ϑ)^(d_T)` is `(s(ϑ)⁻¹)^(d_T)`, and the inverse of the product of the `Z_j(ϑ)/Z_j(1)` is the product of the `Z_j(1)/Z_j(ϑ)`. {lean lines 171-172}

## About this proof
This turns the factorisation 5.4.180 of `Z(ϑ)/Z(1)` into a factorisation of its inverse `Z(1)/Z(ϑ)`, with the same integer `g`. Inverting gives the `d_T`-th power of the inverse scalar times the product of the inverted quotients for the single lifts. This is the form in which 5.1.24 (`heightLe_chainDeterminant_one_div`), its user, bounds heights.

## Not opened
- The proof of 5.4.180.
- The definitions of the data, the target forms, the chain map and the single lifts, the twists and their moduli, and the ratios of Hecke values, beyond the words above.
