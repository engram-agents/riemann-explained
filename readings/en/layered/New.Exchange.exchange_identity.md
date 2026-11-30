## What this proof uses
- Standing assumptions: hermitian spaces `W`, `V`, `V'` over the CM field `E`, of ranks `|n| = |b| + |a|` (the index set of `W` split by `σ`), `|a| = |b| + 2e` and `|b|`; `W` has as many negative signs `q` as `V` and `V'` together, with `2q + 2 ≤ |n|`; weights `μ` at the infinite places with `|n| ≤ 2μ + 2q`; a real Schwartz vector `v` for `(V', W)`.
- The exchange theorem, its constant: there are `C` and a Schwartz vector `x` for `(W, V)` such that every character `ν` of `[U(1)]` of weight `μ` that is tame for `(𝔪, χ)` has some `c ≠ 0` with `‖c‖² = C · L_*(e)`. {lean New.Exchange.exchange_theorem}
- The exchange theorem, its identity: for all matched functions `Φ`, `Ψ` modulo `𝔪`, the theta integral of `(x, Φ)` over `[U(V)]` with characters `γ` and `1` is `c` times that of `(v, Ψ)` over `[U(V')]` with characters `γ` and `γ`, as functions on `U(W)`; here `γ = ν⁻¹ υ^{|n|/2}`. {lean New.Exchange.exchange_theorem}
- Tame characters for a modulus (a nonzero ideal of `O_E` prime to its complex conjugate): `ν` is tame for `𝔪` with weight `μ` and character `χ` if some prime divides `𝔪`, the tame part of `ν` is nontrivial exactly at the primes dividing `𝔪`, and `χ` is its product on `O_E/𝔪`. {lean New.Exchange.IsTameFor}
- The `L`-value product: `L_*(e) = ∏_{w | 𝔪} q_w^{e²} ∏_{1 ≤ z ≤ e} |L^S(z, ν)|²`, with `S` the primes of `𝔪`, `q_w` their residue cardinalities, and `L^S(z, ν)` the Euler product of the base change of `ν` outside `S` and its conjugate; it is not negative. {lean New.Exchange.lValueProd}
- The twist `γ`: for a character `a` of `[U(1)]` and an index set of size `k`, `a υ^{⌊k/2⌋}`, with `υ` the splitting character restricted to the norm-one ideles. {lean New.rankTwist}
- The space character: `α.spaceChar k` is the Hecke character `x ↦ α(x/x̄) υ(x)^{−k}` of `E`, the one attached to a space of rank `k` in a dual pair. {lean New.AutChar.spaceChar}
- Splitting characters: in even rank `|n| = p + q`, the space characters of `α` in rank `p` and of `α'` in rank `q` multiply to the inverse of the base change `x ↦ ν(x/x̄)` exactly if `α α' = ν⁻¹ υ^{|n|/2}`. {lean New.Exchange.spaceChar_mul_spaceChar_eq_iff}
- The theta kernel and its integral: `θ^{S,T}_{a,b}(f)(g, h)` is the theta functional of `Hom(S, T)` applied to the Weil representation `ω_{a,b}(g, h) f`; the theta integral is `g ↦ ∫ θ^{S,T}_{a,b}(f)(g, h) dh` over `[U(T)]`. {lean New.pairTheta} {lean New.Exchange.thetaIntegral}
- The datum modulo `𝔪`: `v ⊗ Ψ ⊗ vac`, the real vector `v`, the function `Ψ` at the primes of `𝔪`, and the vacuum at the other finite places. {lean New.modDatum}
- The twist law: replacing the characters `a`, `b` of a theta kernel `θ^{S,T}` by `a μ` and `b μ'` multiplies its value at `(g, h)`, with `g` in `U(S)` and `h` in `U(T)`, by `μ(det h)/μ'(det g)`. {lean New.pairTheta_twist}
- An inverse character is the inverse of the character's value. {lean New.circleChar_inv_apply}

## Proof
1. The exchange theorem gives `C`, `x` and, for each tame `ν`, a number `c`: this is the case of the splitting characters `α = 1`, `α' = γ`. {lean lines 1070-1072}
2. If `C ≤ 0`, no tame `ν` exists: its `c ≠ 0` would give `‖c‖² > 0`, while `C` times the `L`-value product, which is not negative, is at most `0`; so the statement holds with `C = 1`. {lean lines 1073-1080}
3. Otherwise `C > 0`, and the same `c` has the stated size, which is not `0`. {lean lines 1081-1083}
4. The splitting characters: `|n| = |a| + |b|` is even, so the condition on `α` and `α'` says exactly `α α' = γ`, that is `α' = γ α⁻¹`. {lean lines 1084-1089}
5. The twist law on both kernels gives the same factor `d = α(det g)⁻¹`: on the left, from characters `(γ, 1)` to `(γ, α)`; on the right, from `(γ, γ)` to `(α', γ)`, with `α' = γ α⁻¹`. {lean lines 1090-1098}
6. So the left theta integral is `d` times the one of the exchange theorem, which is `c` times the right one with `(γ, γ)`, and `d` times that kernel is the kernel with `(α', γ)`. {lean lines 1099-1103}

## About this proof
This is the exchange identity in the form its users take: the theta lift from `U(W)` through `V` equals, up to a constant `c`, the lift through `V'`, whose rank is at most that of `V`, for every pair of splitting characters `α`, `α'` with the right product. The size of `c` is given by the partial `L`-values of `ν`, `‖c‖² = C · L_*(e)`, and it does not vanish. The exchange theorem (5.3.207) proves this for one pair, `α = 1` and `α' = γ`. Any other admissible pair differs from it by a twist, and the twist law multiplies both theta kernels by the same factor `α(det g)⁻¹`, so the identity survives. The proof also turns `C > 0` into part of the statement: if `C ≤ 0`, no character of weight `μ` is tame for any modulus. Its users are 5.3.237 and 5.3.266.

## Not opened
- The proof of the exchange theorem (5.3.207), where the constant `C` and the `L`-values come from.
- The proofs of the splitting-character criterion and of the twist law.
- The definitions of Schwartz vectors, matched functions modulo `𝔪`, the Weil representation and the measure on `[U(T)]`, beyond the words above.
