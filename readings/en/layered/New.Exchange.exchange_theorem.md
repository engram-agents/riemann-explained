## What this proof uses
- Standing assumptions: hermitian spaces `W`, `V`, `V'` over the CM field `E`, of ranks `|n| = |b| + |a|` (the index set of `W` split by `σ`), `|a| = |b| + 2e` and `|b|`; `W` has as many negative signs `q` as `V` and `V'` together, with `2q + 2 ≤ |n|`; weights `μ` at the infinite places with `|n| ≤ 2μ + 2q`; a real Schwartz vector `v` for `(V', W)`.
- The negative signs: `negCount` counts the indices with sign `−1`. {lean New.Exchange.negCount}
- Tame characters for a modulus (a nonzero ideal of `O_E` prime to its complex conjugate): `ν` is tame for `𝔪` with weight `μ` and character `χ` if some prime divides `𝔪`, the tame part of `ν` is nontrivial exactly at the primes dividing `𝔪`, and `χ` is its product on `O_E/𝔪`. {lean New.Exchange.IsTameFor}
- Split tame characters: a character `ν` of `[U(1)]` of weight `μ > 0` with a tame part nontrivial exactly on a nonempty finite set `S` of places disjoint from its conjugate. {lean New.Exchange.SplitTameChar}
- Its local character: `t ↦ ν(t/t̄)` on `∏_{w ∈ S} E_w`, extended by `0` to non-invertible elements. {lean New.Exchange.SplitTameChar.semilocalChar}
- The `L`-value product: `L_*(e) = ∏_{w ∈ S} q_w^{e²} ∏_{1 ≤ z ≤ e} |L^S(z, ν)|²`, with `S` the ramified places of the character (here the primes of `𝔪`), extended to negative `e` by `L_*(−e) = L_*(e)⁻¹`. {lean New.Exchange.lValueProd} {lean New.Exchange.lValueProdInt}
- At a natural number `e` the extended product is the ordinary one. {lean New.Exchange.lValueProdInt_natCast}
- For a split tame character it is positive, at every integer `e`. {lean New.Exchange.lValueProdInt_pos}
- The equal rank ratio: for a space `X`, `|I(z)(1)|² / L_*(⌊rk X/2⌋)`, with `I(z)` the theta integral of the pair `(X, X)` at the real vector `z` and the datum `χ⁻¹(det)` on the integral invertible matrices at the ramified places. {lean New.Exchange.equalRankThetaRatio}
- Its value: if `rk W = 2k + 2q` and `k ≤ μ` at every infinite place, there are a Schwartz vector `z` for `(H ⊕ W, H ⊕ W)`, with `H` a hyperbolic plane, and `C₀ ≠ 0` such that the equal rank ratio of `H ⊕ W` at `z` is `C₀` for every split tame character of weight `μ`. {lean New.Exchange.exists_equalRankThetaRatio_eq_const} {lean New.Exchange.hyperbolicSum}
- The exchange for matched local data, its constant: with `W` of even rank `rk V' + rk V` and as many negative signs as `V'` and `V` together, `W₀ = H ⊕ W`, `z` for `(W₀, W₀)` and `v` for `(V', W)`, there are `C` and a Schwartz vector `x` for `(W, V)` such that each split tame `𝔠` of weight `μ` has a number `c` with `C |c|² = L_*(rk V − rk W/2)` times the equal rank ratio of `W₀` at `z`. {lean New.Exchange.exchange_of_matches}
- Its identity: for matched functions `Φ'`, `Ψ'` on the completions at `S`, `Ψ'` locally constant, the integral over `[U(V)]` of the theta kernel of `(W, V)` with characters `γ`, `1` at `(x, Φ')` is `c` times that over `[U(V')]` of the kernel of `(V', W)` with characters `γ`, `γ` at `(v, Ψ')`; `γ = ν⁻¹ υ^{|n|/2}`. {lean New.Exchange.exchange_of_matches}
- From the modulus to the completions: if `𝔠` is ramified exactly at the primes of `𝔪`, matched functions `Φ`, `Ψ` modulo `𝔪` for `χ` give matched functions `Φ'`, `Ψ'` on the completions there, `Ψ'` locally constant, with the same adelic data for every real vector. {lean New.Exchange.exists_areMatched_modDatum_eq}
- The local datum: real part `v`, the function at the ramified places read through the projection to them, and the vacuum elsewhere. {lean New.Exchange.localDatum} {lean New.Exchange.SplitTameChar.readsAt}
- The datum modulo `𝔪`, the twist `γ`, and the theta integral, as in the exchange identity (5.3.208). {lean New.modDatum} {lean New.rankTwist} {lean New.Exchange.thetaIntegral}

## Proof
1. The ranks: `|n| = 2|b| + 2e`, and `|n|/2 − q ≤ μ` at every infinite place, from `|n| ≤ 2μ + 2q`. {lean lines 996-1001}
2. The equal rank ratio of `H ⊕ W` is a constant `C₀ ≠ 0` at a Schwartz vector `z`, the same for every split tame character of weight `μ`; here `k = |n|/2 − q`. {lean lines 1002-1006}
3. The exchange for matched local data, with `V'` and `V`, gives `C` and `x`. The theorem's constant is `C₀/C` and its vector is `x`. {lean lines 1007-1008}
4. A character `ν` tame for `(𝔪, χ)` is a split tame character `𝔠` ramified exactly at the primes of `𝔪`; its weight is positive since `2q + 2 ≤ |n| ≤ 2μ + 2q`. {lean lines 1009-1016}
5. The size: `C |c|² = L_*(|a| − |n|/2) C₀ = L_*(e) C₀`, as `|a| − |n|/2 = e`. Since `L_*(e) > 0` and `C₀ ≠ 0`, both `C` and `c` are nonzero, and `|c|² = (C₀/C) L_*(e)`. {lean lines 1017-1028}
6. The identity: matched functions modulo `𝔪` become locally constant matched functions on the completions with the same data, so the exchange for matched local data applies. {lean lines 1029-1039}

## About this proof
This is the exchange theorem in global form: for every character `ν` of weight `μ` tame for a modulus `𝔪`, the theta lift from `U(W)` through `V` is `c` times the lift through `V'`, on matched functions modulo `𝔪`, with `|c|²` a fixed constant times the partial `L`-values `L_*(e)` of `ν`. The work is in the exchange for matched local data (5.3.192), which gives the identity with a constant `c` whose size involves `L_*(e)` and the equal rank ratio of a larger space `H ⊕ W`. This proof makes that size uniform. The equal rank ratio is one nonzero constant `C₀` for all split tame characters of weight `μ` (5.3.204), so `|c|² = (C₀/C) L_*(e)` with `C₀/C` independent of `ν`. It also translates between the two languages: characters tame for a modulus become split tame characters, and functions modulo `𝔪` become functions on the completions. Since `L_*(e) > 0` and `C₀ ≠ 0`, the constant `c` cannot vanish. Its user is the exchange identity (5.3.208), which allows any splitting characters.

## Not opened
- The proof of the exchange for matched local data (5.3.192), where the identity and the `L`-values come from.
- The proof that the equal rank ratio is constant (5.3.204), and of the passage from functions modulo `𝔪` to the completions (5.3.206).
- The definitions of Schwartz vectors, matched functions, the hyperbolic plane's role, and the theta integral of the large pair, beyond the words above.
