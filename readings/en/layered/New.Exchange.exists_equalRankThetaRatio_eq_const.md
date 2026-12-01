## What this proof uses
- Standing assumptions: a hermitian space `W` over a CM field `E` with Weil data, with signs `s` on its index set; `q` its number of negative signs; weights `μ` at the infinite places; a natural `k` with `rk W = 2k + 2q` and `k ≤ μ` at every infinite place. {lean New.Exchange.exists_equalRankThetaRatio_eq_const}
- The negative signs: `negCount` counts the indices with sign `−1`; it adds over a sum of sign vectors, and is `0` for all signs `+1` and the size of the index set for all signs `−1`. {lean New.Exchange.negCount_sumElim} {lean New.Exchange.negCount_one_and_neg_one}
- The equal rank ratio: for a space `X`, a real vector `v` and a split tame character `𝔠` with semilocal character `χ`, `|I(v)(1)|² / L_*(⌊rk X/2⌋)`, with `I(v)` the theta integral of the pair `(X, X)` at `v` and the datum `χ⁻¹(det)` on the integral invertible matrices at the ramified places. {lean New.Exchange.equalRankThetaRatio}
- The `L`-value product: `L_*(m) = ∏_{w ∈ S} (#𝔽_w)^{m²} ∏_{1 ≤ i ≤ m} |L^S(i, ν)|²`, with `ν` the character of `𝔠`, `S` its ramified places and `#𝔽_w` the size of the residue field at `w`.
- The conclusion (5.3.204): there are a Schwartz vector `v` (all Fock moments finite) for `(H ⊕ W, H ⊕ W)`, with `H` a hyperbolic plane, and `C ≠ 0` such that the equal rank ratio of `H ⊕ W` at `v` is `C` for every split tame character of weight `μ`.
- The first floor (5.3.201): for `J` the standard positive definite space of rank `2k` with `k ≤ μ` at every infinite place, some Schwartz vector for `(H ⊕ J, H ⊕ J)` has equal rank ratio one number `C ≠ 0` for all split tame characters of weight `μ`. {lean New.Exchange.exists_equalRankThetaRatio_const_ne_zero}
- Adding a plane (5.3.202): if `X` has even rank and `X′ = X ⊕ H` by an adapted splitting, each Schwartz vector `v` for `(X, X)` has a Schwartz vector `v′` for `(X′, X′)` and `C > 0`, the same for all split tame characters `𝔠` of weight `μ`, with the ratio of `X′` at `v′` equal to `C` times that of `X` at `v`. {lean New.Exchange.exists_equalRankThetaRatio_add_plane}
- Only the signs count (5.3.203): if `Y` has even rank and an adapted splitting `Y = X ⊕ H`, then any space `Y₁` with the signs of `Y` has, at every Schwartz vector, the same equal rank ratio as `Y`, for every split tame character. {lean New.Exchange.equalRankThetaRatio_eq_of_signs_eq}
- Adapted splittings exist (5.3.164): for signs `τ` whose rank is that of `X` plus `2|p|` and whose number of negative signs is `|p|` plus that of `X`, some space `X′` with signs `τ` has an adapted splitting over `X` with frames indexed by `p` (orthonormal at the infinite places, integral at the finite places). {lean New.Exchange.exists_isBaseAdapted}

## Proof
1. `H ⊕ W` has even rank `2(1 + k + q)`. Induction on `q`, for all `W` at once. {lean lines 817-819}
2. For `q = 0` all signs are `+1`, so `H ⊕ W` has the signs of `H ⊕ J`, `J` the standard space of rank `2k`. The first floor (5.3.201) gives `v` and `C` for `H ⊕ J`, and only the signs count (5.3.203, with the splitting of `H ⊕ J` by its plane) moves them to `H ⊕ W`. {lean lines 820-827}
3. For `q + 1`, let `W₀ = H^q ⊕ J`, which has `q` negative signs and rank `2k + 2q`; the induction hypothesis gives `v` and `C` for `H ⊕ W₀`. {lean lines 828-834}
4. Some `Y` with the signs of `H ⊕ W` has an adapted splitting `Y = (H ⊕ W₀) ⊕ H` (5.3.164). Adding a plane (5.3.202) gives `v′` and `C′ > 0` with `ratio(Y, v′) = C′ ratio(H ⊕ W₀, v)`; only the signs count (5.3.203) moves it to `H ⊕ W`, with constant `C′ C ≠ 0`. {lean lines 835-842}

## About this proof
This shows that the equal rank ratio of `H ⊕ W` has, at a suitable Schwartz vector, one nonzero value for every split tame character of weight `μ`. The positive definite case is the first floor (5.3.201). Each negative sign of `W` is traded for a hyperbolic plane: `W` with `q` negative signs has the signs of `H^q ⊕ J`, the ratio depends only on the signs, for spaces of even rank with an adapted plane (5.3.203), and adding a plane multiplies the ratio by a positive constant that does not depend on the character (5.3.202). An induction on `q` assembles the constant. Its user is the exchange theorem (5.3.207, `exchange_theorem`).

## Not opened
- The proofs of 5.3.201, 5.3.202, 5.3.203 and 5.3.164.
- The definitions of hermitian spaces and their signs, Schwartz vectors, split tame characters and their semilocal characters, the theta integral of the pair `(X, X)`, adapted splittings and hyperbolic sums, beyond the words above.
