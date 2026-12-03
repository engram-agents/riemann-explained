## What this proof uses
- Standing assumptions: `K` a number field with a chosen complex embedding `Φ_w` for each infinite place `w`; `ψ ≠ 1` a character of the finite ideles of `K` of type `n`, with integers `n_w` at the infinite places: its kernel is open and `ψ(y) ∏_w (Φ_w(y)/|Φ_w(y)|)^(n_w) = 1` for `y ∈ K^×`, read diagonally as a finite idele; `S` a finite set of finite places. {lean New.IsHeckeOfType}
- Coefficients and Euler products: for a finite set `Q` of finite places, `c_Q(v) = ψ(ϖ_v)`, the value of `ψ` at the chosen uniformiser of `K_v` placed at `v`, for `v ∉ Q`, and `0` for `v ∈ Q`; `L_Q(s) = ∏_v (1 − c_Q(v) q_v^(−s))⁻¹` over the finite places, `q_v` the norm of `v`, for real `s > 1`. {lean New.heckeCoeff} {lean New.eulerProd}
- Values of absolute value one: `|ψ(ξ)| = 1` for every finite idele `ξ`. {lean New.IsHeckeOfType.norm_eq_one}
- Removing finitely many factors: if `|b(v)| ≤ 1` at every finite place and `P_Q(s) = ∏_{v ∈ Q} (1 − b(v) q_v^(−s))` for a finite set `Q`, then `P_Q` is analytic at `1` with `P_Q(1) ≠ 0`, and for real `s > 1` setting `b` to `0` on `Q` multiplies the Euler product by `P_Q(s)`. {lean New.eulerProd_erase}
- Hecke's theorem with a factor: for `ψ ≠ 1` of type `n` there are a finite set `T` of finite places and `F`, `G`, analytic at `1`, with `G(1) ≠ 0` and `F(s) = G(s) L_T(s)` for real `s > 1`. {lean New.IsHeckeOfType.exists_analyticAt_one_mul_eulerProd}

## Proof
1. Write `S` as a finite set of places. Hecke's theorem with a factor gives `T`, `F` and `G` with `F(s) = G(s) L_T(s)` for real `s > 1`. {lean lines 818-819}
2. Take `b(v) = ψ(ϖ_v)` at every finite place, so `|b(v)| = 1` and `L_∅` is its Euler product. Removing the factors at `Q = S` and at `Q = T` gives `P_Q` analytic at `1`, `P_Q(1) ≠ 0`, and `L_Q(s) = L_∅(s) P_Q(s)` for `s > 1`. {lean lines 820-826}
3. So the denominator `G P_T` is analytic at `1` and not `0` there, and the quotient `F P_S / (G P_T)` is analytic at `1`. {lean lines 827-830}
4. Near `1` the denominator stays nonzero. There, for `s > 1`, `F P_S = G L_∅ P_T P_S = G P_T L_S`, so the quotient is `L_S(s)`. {lean lines 831-834}

## About this proof
Hecke's theorem, proved in the background, gives the Euler product of `ψ` near `s = 1` only for some finite set `T` of removed factors, and only up to an analytic factor `G` that is nonzero at `1`. This lemma moves from `T` to any finite set `S`. Removing the factors at a finite set multiplies the product by a finite product `P` that is analytic and nonzero at `1`, because `|ψ| = 1`. So the quotient `F P_S / (G P_T)` continues `L_S` to a neighbourhood of `1`. Its users show that `L_S` is continuous on `s ≥ 1`, and that the coefficients `c_S` have mean `−m` over the primes of degree one, with `m` the order of vanishing of `F` at `1`; when `m = 0`, `L_S` has no zero on `s ≥ 1`.

## Not opened
- The proofs of Hecke's theorem with a factor, of removing finitely many factors, and of `|ψ| = 1`.
