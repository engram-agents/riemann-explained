## What this proof uses
- Standing assumptions: data `D` for parameters `P`; degrees `l(τ)` at the infinite places with `κ(τ) ≤ l(τ) ≤ κ(τ) + x^42`, `κ` the weights.
- A nonzero vacuum value: for a standard space `V`, some finite adelic vector `x` has `intVacuum V (finVec x) ≠ 0`. {lean New.Parameters.exists_intVacuum_ne_zero}
- A tight frame: there is a tight frame `w` of length `M` with multiplicities at least `6 f b`, and at every prime a member whose form has unit coefficients. {lean New.Data.exists_isTightFrame}
- Small conjugates: for degrees `l ≤ κ + x^42`, every conjugate of `t = M^{12f} c₀ ∏_τ B_τ²` is at most `exp(f m b/k)`. {lean New.Data.norm_map_mul_intVacuum_le}
- The losses are nonzero: each loss product `B_τ` is a nonzero natural number. {lean New.Data.lossProduct_ne_zero}
- The degree is small: the weight satisfies `κ + x^42 ≤ 2b`. {lean New.Data.weight_add_x_pow_le_two_mul_b}
- The bound on one curve, twelve copies: for degrees between the weights and `κ + x^42`, `v(l!) + val₁₂(l) ≤ S_p + 2 ∑_τ v(B_τ)`. {lean New.Data.leastValLE_twelve}
- Reduction to the curve: some Taylor coefficient of degree `l` of an indicator datum, times `vacuumScale^{12}`, has valuation at most `val₁₂(l) + v(M^{12f} c₀)`. {lean New.Data.exists_le_norm_coeff_indicatorDatum}
- Valuations of products: the `p`-adic norm of a product of nonzero natural numbers is `p` to minus the sum of their valuations. {lean New.Data.norm_natCast_prod_eq_rpow_neg_sum}

## Proof
1. Take a finite adelic vector `y` at which the integral vacuum has a nonzero value `c₀`, and a tight frame of length `M` with large multiplicities and a unit form at every prime. {lean lines 391-395}
2. Put `t = M^{12f} c₀ ∏_τ B_τ²`. It is nonzero and its conjugates are at most `exp(f m b/k)`, which gives the first two claims. {lean lines 396-401}
3. Fix the modulus, a prime `p` and `ιₚ`. Each `l_τ` is at most `2b`, so the total degree is at most a third of every multiplicity of the frame. {lean lines 402-410}
4. By the bound on one curve, `val₁₂(l) ≤ S_p + 2 ∑_τ v(B_τ) − ∑_τ v(l_τ!)`. {lean lines 411-416} {ai}
   Here the prime sum is a ceiling, not a floor. In twelve copies of the theta product times monomials in `y`, some coefficient of degree `l` has valuation at most the forced divisibility `S_p`, up to the losses `B_τ` and the factorials. In one of the three cases of the bound (`p ≤ k`), near pairs `(τ, e)` are coupled `⌊l_τ/p^e⌋` times at the rate `γ_p`, and the rest of the degree comes from a form with unit coefficients.
5. The reduction to the curve gives an exponent `γ` of degree `l` and a class `y₀` modulo `π_M` whose coefficient in the indicator datum, times `vacuumScale^{12}`, has valuation at most `val₁₂(l) + v(M^{12f} c₀)`. {lean lines 417-418}
6. Multiply by `∏_τ l_τ!` and divide by `t`: the valuations of the factorials and of the `B_τ²` cancel, and what is left is at most `S_p`. {lean lines 419-443}

## About this proof
This is sharpness. The count of part 2 forces the jets of the theta functions to be divisible by `p` to at least the forced divisibility `S_p`, the sum over the places of the local prime sums at the weights; this theorem says that, for degrees `l` from the weights `κ` up to `κ + x^42` and for indicator data of the vacuum, there is one number `t ≠ 0` with small conjugates such that at every prime some coefficient, times `vacuumScale^{12} ∏ l_τ!` and divided by `t`, is divisible no further than `S_p`. The family here (twelve copies of the theta product, as indicator data) is not the family of the count (jets along products of minors), so the two together do not by themselves say the divisibility is exactly `S_p` for one object; what they show is that `S_p` is a forced bound in one setting and an attained one in another, so it can be used on both sides of an inequality. That is how it is used: its one user is a theorem of the part 'Lower bound: one lift', which bounds an inner product of a test form with a trivial lift from below. For one curve, sharpness at inert primes (slope `p/(p² − 1)`, attained in infinitely many degrees) is known (the file cites Bannai–Kobayashi, Bannai–Kobayashi–Yasuda, Schneider–Teitelbaum); here it holds for indicator data of the vacuum on a tight frame, at all primes at once, with a single `t`.

## Not opened
- The bound on one curve with twelve copies: near pairs, couplings and the unit coefficients.
- The reduction from indicator data to the curve, by Fourier inversion and the vacuum.
- The existence of the tight frame and the size of the integral vacuum.
- How the lower bound for one lift uses this theorem.
