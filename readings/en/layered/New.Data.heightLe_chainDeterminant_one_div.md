## What this proof uses
- Standing assumptions: data `D` with `m = D.m` lifts, the dimension `d_T = D.targetDim` of the space of target forms (the good forms on the hermitian space `Y₀ = D.spaceY 0`), the numbers `f`, `a`, `b`, `k`, `t` and `x₁` of the data, and `log b = D.logB`. {lean New.Data.heightLe_chainDeterminant_one_div} {lean New.Data.targetDim}
- Heights: a family `y` of complex numbers, one for each pair `ι` of a prime `l` and an isomorphism `ℂ ≃ ℚ̄_l`, has height at most `c` if some `H ≠ 0`, `α` and `h_l ≥ 0` have `|σ H| ≤ exp(α)` for every automorphism `σ` of `ℂ`, `|ι(H y_ι)| ≤ l^(h_l)` for every `ι`, and `α + Σ_{l ∈ T} h_l log l ≤ c` for every finite set `T` of primes. {lean New.HeightLe} {lean New.PrimePadicIso}
- Determinants: for an `m`-fold twist `ϑ` (`1` the trivial one), `Z(ϑ) = D.chainDeterminant ϑ` is the Gram determinant `det(u* u)` of the chain map `u = Θ ϑ` on the target forms, and `Z_j(ϑ) = D.liftDeterminant ϑ j` is that of the `j`-th single lift for the twist `ϑ^j`, restricted to the good forms on the hermitian space `W_j = D.spaceW j`. {lean New.Data.chainDeterminant} {lean New.Data.liftDeterminant}
- Small ratios: a family `θ` of `m`-fold twists, one for each `ι`, has small ratios if the norm of the modulus of `θ ι` is prime to the prime of `ι` and, for `1 ≤ j ≤ m`, every ramified pair and each sign, the inverse ratios of L-values at the `j`-th powers of the `θ ι` or at their inverses form a family of height at most `x₁`. {lean New.Data.HasSmallRatios}
- The factorisation (5.1.23): some integer `g` has, for every `m`-fold twist `ϑ`, `Z(1)/Z(ϑ) = (s(ϑ)⁻¹)^(d_T) · ∏_{1 ≤ j ≤ m} Z_j(1)/Z_j(ϑ)`, where `s(ϑ) = N(ϑ)^(g/2) ∏_{1 ≤ i < j ≤ m} R_{ij}(ϑ)`, `N(ϑ) = ϑ.normQ` the norm of the modulus of `ϑ`, and `R_{ij}(ϑ) = D.quotientRatio i j ϑ`. {lean New.Data.exists_chainDeterminant_one_div_eq} {lean New.Data.TameChar.normQ}
- Ratios of Hecke values (`quotientRatio`): `R_{ij}(ϑ)` is a product of `t` ratios of Hecke values of the quotient of the `j`-th and `i`-th untwisted lift characters at `ϑ^(j−i)`. {lean New.Data.quotientRatio}
- Inverse ratios (5.4.181): for a family `θ` with small ratios and any integer `g`, the family `ι ↦ s(θ ι)⁻¹` has height at most `m · m · (t x₁)`. {lean New.Data.HasSmallRatios.heightLe_inv_rpow_mul_prod_quotientRatio}
- Calculus of heights: if `y` has height at most `c ≤ c'` and each `y'_ι` is `l`-adically no larger than `y_ι` under `ι`, then `y'` has height at most `c'`; the bounds of a pointwise product add, those of a finite product add over its factors, and the `n`-th power has bound `n c`. {lean New.HeightLe.mono} {lean New.HeightLe.mul} {lean New.HeightLe.prod} {lean New.HeightLe.pow}
- Sizes (1.3.142, 1.3.113): for numbers `F`, `G` with bounds recorded in the data, if `|F| ≤ exp(v)`, `exp(v′) ≤ G` and `v < v′`, then `F ≤ G`; a number with a lower bound `exp(v)` is positive. {lean New.Data.le_of_hasLogBound} {lean New.Data.HasLogBound.pos}
- The main amount: `D.mainAmount = m k D.directionAmount`. {lean New.Data.mainAmount}
- The conclusion: if `θ` has small ratios and, for `1 ≤ j ≤ m`, the family `ι ↦ Z_j(1)/Z_j(θ ι)` has height at most `d_T (f a (log b)⁴/m − k D.directionAmount)`, then `ι ↦ Z(1)/Z(θ ι)` has height at most `d_T (b + f a (log b)⁴ − D.mainAmount)`. {lean New.Data.heightLe_chainDeterminant_one_div}

## Proof
1. Take the integer `g` of the factorisation, and let `s(ϑ) = N(ϑ)^(g/2) ∏_{1 ≤ i < j ≤ m} R_{ij}(ϑ)`. {lean lines 186-189}
2. By 5.4.181 the family `ι ↦ s(θ ι)⁻¹` has height at most `m · m · (t x₁)`, and the sizes of the data give `m · m · (t x₁) ≤ b`, so its height is at most `b`. {lean lines 190-194}
3. The product over `1 ≤ j ≤ m` of the families `ι ↦ Z_j(1)/Z_j(θ ι)` has height at most `m · d_T (f a (log b)⁴/m − k D.directionAmount)`. As `m > 0` and `D.mainAmount = m k D.directionAmount`, this is `d_T (f a (log b)⁴ − D.mainAmount)`. {lean lines 195-202}
4. The `d_T`-th power of the family of step 2, times that product, has height at most `d_T b + d_T (f a (log b)⁴ − D.mainAmount)`, which is `d_T (b + f a (log b)⁴ − D.mainAmount)`. By the factorisation it is the family `ι ↦ Z(1)/Z(θ ι)`. {lean lines 203-204}

## About this proof
This bounds the height of the family of quotients `Z(1)/Z(θ ι)` of Gram determinants of the chain map, given bounds for the single lifts. The factorisation splits the quotient into a `d_T`-th power of an inverse scalar, made of a power of the norm of the modulus and of ratios of Hecke values, times the quotients for the `m` single lifts. Small ratios bound the scalar's inverse by `b`, and heights add over products. Its user is 5.1.25 (`integral_forms_long`).

## Not opened
- The proofs of 5.1.23, 5.4.181 and the lemmas on heights and sizes.
- The definitions of the data and its numbers, the target forms, the chain map and the single lifts, the twists and their moduli, ramified pairs, the ratios of L-values and Hecke values, and the direction amount, beyond the words above.
