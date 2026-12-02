## What this proof uses
- Standing assumptions: a CM field `E` with Weil data; weights `μ` at the infinite places of `E`; a natural `k` with `k ≤ μ` at every infinite place; `J` the standard positive definite space of rank `2k`, all its signs `+1`; `H` a hyperbolic plane. {lean New.Exchange.exists_equalRankThetaRatio_const_ne_zero}
- Split tame characters: such a character `𝔠` of weight `μ` has a character `ν` of `[U(1)]` of weight `μ > 0` with a tame part nontrivial exactly on a nonempty finite set `S` of places disjoint from its conjugate. {lean New.Exchange.SplitTameChar}
- The conclusion (5.3.201): some Schwartz vector `v` (all Fock moments finite) for `(H ⊕ J, H ⊕ J)` and some real `C ≠ 0` have the equal rank ratio of `H ⊕ J` at `v` equal to `C` for every split tame character of weight `μ`. {lean New.Exchange.exists_equalRankThetaRatio_const_ne_zero} {lean New.Exchange.IsSchwartzVector}
- The equal rank ratio (5.3.105): for a space `X`, a real vector `v` and a split tame character `𝔠` with semilocal character `χ`, `|I(v)(1)|² / L_*(⌊rk X/2⌋)`, with `I(v)` the theta integral of the pair `(X, X)` at `v`. {lean New.Exchange.equalRankThetaRatio}
- The theta integral `I(v)`: both its characters are `ν⁻¹υ^{⌊rk X/2⌋}` (`υ` that of the Weil data on the norm-one ideles); its datum is `χ⁻¹(det)` on the integral invertible matrices at the places of `S` and the vacuum elsewhere. {lean New.Exchange.thetaLarge}
- The `L`-value product `L_*(j)` of `𝔠`, built from the sizes of the residue fields at `S` and the absolute values of the partial `L`-values of `ν`, is positive for every integer `j`. {lean New.Exchange.lValueProdInt_pos}
- The vacuum: the vacuum vector is a Schwartz vector. {lean New.Fock.isSchwartzVector_vacVector}
- Non-vanishing (5.3.196): for each split tame character `𝔠` of weight `μ`, some Schwartz vector for `(H ⊕ J, H ⊕ J)` has the equal rank ratio of `H ⊕ J` at `𝔠` not zero. {lean New.Exchange.exists_equalRankThetaRatio_ne_zero}
- The square is constant (5.3.200): for any positive definite space `J′` of rank `2k` and any Schwartz vector `v` for `(H ⊕ J′, H ⊕ J′)`, some real `D` is the square of the equal rank ratio of `H ⊕ J′` at `v` for every split tame character of weight `μ`. {lean New.Exchange.exists_equalRankThetaRatio_sq_eq}

## Proof
1. If there is no split tame character of weight `μ`, the vacuum vector and `C = 1` satisfy the conclusion, which then asks nothing. {lean lines 726-727}
2. Otherwise fix one, `𝔠₀`. Non-vanishing gives a Schwartz vector `v` whose ratio at `𝔠₀` is not zero. {lean lines 728-728}
3. The square is constant, for `J′ = J` and this `v`: some `D` is the square of the ratio at `v` for every `𝔠`. {lean lines 729-730}
4. The ratio at `v` is at least `0` for every `𝔠`: it is a square divided by `L_*(k + 1) > 0`, `k + 1` being half the rank of `H ⊕ J`. {lean lines 731-733}
5. Take `C` the ratio at `𝔠₀`, not zero by step 2. For every `𝔠` the ratios at `𝔠` and at `𝔠₀` are at least `0` with the same square `D`, so they are equal. {lean lines 734-735}

## About this proof
This is the first floor of the induction in 5.3.204 (`exists_equalRankThetaRatio_eq_const`), which builds a constant ratio for every space of the right signs from this one by adding hyperbolic planes. The two inputs are proved elsewhere: non-vanishing at one character, and the exchange identity used twice, which makes the square of the ratio one number for all characters. What this proof adds is the sign: the ratio is a squared absolute value over a positive `L`-value product, so it is at least `0`, and a number at least `0` is fixed by its square. Without the sign the square would not decide it: `2² = (−2)² = 4`. Its user is 5.3.204.

## Not opened
- The proofs of non-vanishing (5.3.196) and of the constant square (5.3.200).
- The definitions of the theta integral, the Fock space and its moments, the vacuum vector, the `L`-value product, the hyperbolic plane and the standard space, beyond the words above.
