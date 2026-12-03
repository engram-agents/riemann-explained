## What this proof uses
- Standing assumptions: a CM field `E` with Weil data; weights `μ` at the infinite places of `E`; a natural `k` with `k ≤ μ` at every infinite place; `J` the standard positive definite space of rank `2k`, all its signs `+1`; `H` a hyperbolic plane; `Y = H ⊕ J`. {lean New.Exchange.exists_equalRankThetaRatio_ne_zero} {lean New.stdSpace} {lean New.Exchange.hyperbolicSum}
- Split tame characters: such a character `𝔠` of weight `μ` has a character `ν` of `[U(1)]` of weight `μ > 0` with a tame part nontrivial exactly on a nonempty finite set `S` of places disjoint from its conjugate. {lean New.Exchange.SplitTameChar}
- The conclusion (5.3.196): for each split tame character `𝔠` of weight `μ`, some Schwartz vector `v` (all Fock moments finite) for `(Y, Y)` has the equal rank ratio of `Y` at `𝔠` and `v` not zero. {lean New.Exchange.exists_equalRankThetaRatio_ne_zero}
- The theta integral of a pair `(W, V)`, for a real vector `v` and a function `Φ` at the places of `S`: the integral over `[U(V)]` of the datum with real part `v`, `Φ` at `S` and the vacuum elsewhere, a function on the unitary group of `W`; both its characters are `ν⁻¹υ^{⌊rk W/2⌋}`, `υ` that of the Weil data on the norm-one ideles. {lean New.Exchange.thetaLarge}
- The equal rank ratio (5.3.105): for a space `X`, a real vector `v` and a split tame character `𝔠` with semilocal character `χ`, `|I(v)(1)|² / L_*(⌊rk X/2⌋)`, with `I(v)` the theta integral of `(X, X)` at `v` and `Φ = χ⁻¹(det)` on the integral invertible matrices. {lean New.Exchange.equalRankThetaRatio}
- Vanishing (5.3.177): the theta integral of a pair `(W, V)` vanishes if it is zero at every point of the unitary group of `W`, on every Schwartz vector and every standard datum: `χ⁻¹` of the determinant of an integral matrix completed to a square one. {lean New.Exchange.ThetaLargeVanishes} {lean New.stdRowDatum}
- Ratio zero (5.3.195): if the equal rank ratio of `Y` at `𝔠` is zero at every Schwartz vector, the theta integral of `(H^{2k} ⊕ Y, J⁻ ⊕ Y)` vanishes, `J⁻` being `J` with all signs `−1`. {lean New.Exchange.thetaLargeVanishes_of_equalRankThetaRatio_eq_zero} {lean New.Space.neg}
- Descent (5.3.181): for `j ≥ 1` and `k ≤ μ` at every infinite place, if the theta integral of `(W′, V′)` vanishes, `W′` has the rank and the number of negative signs of `W ⊕ H^j`, `V′` has the number of negative signs of `V ⊕ H^j`, `W` has even rank and `−k ≤ rk V − rk W/2`, then that of `(W, V)` vanishes. {lean New.Exchange.ThetaLargeVanishes.of_add_planes}
- Signs: the number of negative signs adds over a direct sum; it is `0` when all signs are `+1` and the rank when all are `−1`. {lean New.Exchange.negCount_sumElim} {lean New.Exchange.negCount_one_and_neg_one}
- The vacuum: the vacuum vector is a Schwartz vector. {lean New.Fock.isSchwartzVector_vacVector}
- The standard datum `χ⁻¹(det)` on integral invertible matrices has the value `1` at the identity matrix. {lean New.Exchange.stdColDatum_one_one}
- The pair `(W, 0)`: its theta integral at `1`, on the vacuum and a function `Φ` at the ramified places of `𝔠`, is the volume of `[U(0)]`, the domain of integration, times `Φ(0)`. {lean New.Exchange.thetaLarge_stdSpace_empty_vacVector_one}

## Proof
1. Suppose not: for this `𝔠` the ratio of `Y` is zero at every Schwartz vector. Then, by ratio zero (5.3.195), the theta integral of `(H^{2k} ⊕ Y, J⁻ ⊕ Y)` vanishes. {lean lines 546-553}
2. Descend along `j = 2k + 1` planes to `(J, 0)`: `H^{2k} ⊕ Y` has rank `6k + 2` and `2k + 1` negative signs, one per plane, and `J⁻ ⊕ Y` has `2k + 1`. As `J` has even rank and `−k ≤ 0 − k`, the theta integral of `(J, 0)` vanishes. {lean lines 554-556}
3. So it is zero at `1`, on the vacuum vector, a Schwartz vector, and on the row datum of the identity matrix, whose value at the empty matrix `0` is the standard datum at the identity matrix, `1`. {lean lines 557-560}
4. By the pair `(W, 0)`, that integral is the volume of `[U(0)]` times `1`. A volume of this group is not zero, a contradiction. {lean lines 561-563}

## About this proof
The proof is by contradiction, and the work is in two lemmas proved elsewhere. If the equal rank ratio of `Y = H ⊕ J` were zero at every Schwartz vector, 5.3.195 turns that into the vanishing of a larger theta integral, of `(H^{2k} ⊕ Y, J⁻ ⊕ Y)`. Descent (5.3.181) then strips `2k + 1` hyperbolic planes from each side, which keeps the vanishing, and reaches the pair `(J, 0)`. There the theta integral of the vacuum is no longer an unknown: it is a volume, which cannot be zero. The numbers in step 2 are what descent asks: both spaces gain `2k + 1` negative signs, and the first gains `2(2k + 1)` in rank. Its user is 5.3.201, which turns this one character into a constant ratio for all of them.

## Not opened
- The proofs of ratio zero (5.3.195), of descent (5.3.181) and of the value on the pair `(W, 0)`.
- The definitions of the theta integral, the standard data and the Schwartz vectors, beyond the words above.
