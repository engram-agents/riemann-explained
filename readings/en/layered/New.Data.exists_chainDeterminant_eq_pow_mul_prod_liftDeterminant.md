## What this proof uses
- Standing assumptions: data `D` with `m = D.m` lifts, and `d_T = D.targetDim` the dimension of the space of target forms (the good forms on the hermitian space `Y₀ = D.spaceY 0`). {lean New.Data.exists_chainDeterminant_eq_pow_mul_prod_liftDeterminant} {lean New.Data.targetDim} {lean New.Data.spaceY}
- Determinants: for an `m`-fold twist `ϑ`, `Z(ϑ) = D.chainDeterminant ϑ` is the Gram determinant `det(u* u)` of the chain map `u = Θ ϑ` on the target forms, and `Z_j(ϑ) = D.liftDeterminant ϑ j` is that of the `j`-th single lift for `ϑ^j` on the good forms on `W_j = D.spaceW j`. {lean New.Data.chainDeterminant} {lean New.Data.Θ} {lean New.Data.liftDeterminant}
- The scalar: for an integer `g`, `s(ϑ) = N(ϑ)^(g/2) ∏_{1 ≤ i < j ≤ m} R_{ij}(ϑ)`, with `N(ϑ) = ϑ.normQ` the norm of the modulus of `ϑ` and `R_{ij}(ϑ) = D.quotientRatio i j ϑ` a product of `t = D.t` ratios of Hecke values of the quotient of the `j`-th and `i`-th untwisted lift characters at `ϑ^(j−i)`. {lean New.Data.TameChar.normQ} {lean New.Data.quotientRatio}
- Rallis series: for a tame character `χ`, `T_j(χ)` is the series of Rallis' formula for the `j`-th lift at `χ`, acting on the target forms as a spherical Hecke operator, and `τ_j(χ) = (D.descentPair χ j).twistFactor`; `T(ϑ)` is the product of the `T_j(ϑ^j)` in the order `j = 1, …, m`. {lean New.Data.rallisProduct} {lean New.Data.descentPair}
- Norm of the chain (5.4.177): some real `C₀ > 0`, integer `g` and numbers `c(ϑ)` have, for every `m`-fold twist `ϑ`, `|c(ϑ)| = C₀ s(ϑ)` and `u* u = c(ϑ) τ_1(ϑ)^m T(ϑ)`. {lean New.Data.exists_adjoint_chain_comp_eq_smul_rallisProduct}
- The single lifts (5.4.168): for `1 ≤ j ≤ m` some `A_j ≠ 0` has, for every tame character `χ`, the Gram determinant of the `j`-th single lift for `χ` on the good forms equal to `(A_j τ_j(χ))^(d_T) det T_j(χ)`. {lean New.Data.exists_normDet_goodLift_sq_eq}
- The conclusion: some real `C > 0` and integer `g` have, for every `m`-fold twist `ϑ`, `Z(ϑ) = (C s(ϑ))^(d_T) · ∏_{1 ≤ j ≤ m} Z_j(ϑ)`, with `s(ϑ)` for that `g`. {lean New.Data.exists_chainDeterminant_eq_pow_mul_prod_liftDeterminant}

## Proof
1. Take `C₀`, `g` and `c` from the norm of the chain and the `A_j` from the single lifts, and set `C = C₀ / |∏_j A_j|`, which is positive as no `A_j` is `0`. {lean lines 358-365}
2. The powers `ϑ^j` have the same modulus as `ϑ`, hence the same twist factor `τ_1(ϑ)`, so `Z_j(ϑ) = (A_j τ_1(ϑ))^(d_T) det T_j(ϑ^j)`. The determinant of `T(ϑ)` is the product of the `det T_j(ϑ^j)`. {lean lines 366-376}
3. Taking determinants in the norm of the chain, `Z(ϑ) = (c(ϑ) τ_1(ϑ)^m)^(d_T) ∏_j det T_j(ϑ^j)`, which by step 2 is `(c(ϑ) / ∏_j A_j)^(d_T) ∏_{1 ≤ j ≤ m} Z_j(ϑ)`. {lean lines 377-387}
4. `Z(ϑ)` and the `Z_j(ϑ)` are squares of real numbers, so they equal their absolute values; taking absolute values and `|c(ϑ)| = C₀ s(ϑ)` gives `Z(ϑ) = (C s(ϑ))^(d_T) ∏_{1 ≤ j ≤ m} Z_j(ϑ)`. {lean lines 388-390}

## About this proof
This is the determinant formula for the chain map: the Gram determinant of the chain of `m` lifts is a `d_T`-th power of a scalar `C s(ϑ)` times the product of the Gram determinants of the single lifts. Both sides go through Rallis' formula: the chain's `u* u` is a scalar times the product of the Rallis series of the `m` lifts (5.4.177), and each single lift's determinant is a scalar power times the determinant of its own series (5.4.168). The series and the twist factor `τ_1(ϑ)`, shared by all powers of `ϑ`, cancel, leaving the modulus of the chain's scalar, `C₀ s(ϑ)`, over the constants `A_j`. Its user is 5.4.179 (`exists_div_chainDeterminant_one_eq`).

## Not opened
- The proofs of 5.4.177 and 5.4.168.
- The definitions of the data and its numbers, the target forms, the chain map and the single lifts, the Rallis series and the twist factor, the twists and their moduli, and the ratios of Hecke values, beyond the words above.
