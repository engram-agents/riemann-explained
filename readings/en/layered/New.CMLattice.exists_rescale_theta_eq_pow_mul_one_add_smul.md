## What this proof uses
- Standing assumptions: a CM curve `C` for `K = ℚ(√−d)` and a prime `p` that does not split in `K` (`χ_K(p) ≠ 1`).
- `θ` under multiplication by `π_p`: `θ(π_p z) = θ(z)^{q_p} R(x(z))` as series over `ℂ_p`, for a polynomial `R` of degree less than `q_p/2`. {lean New.CMLattice.exists_rescale_theta_eq_pow_mul_aeval}
- The logarithm of the quotient: if `θ(δ z) = θ(z)^n u`, then `exp(n g(z) − g(δ z)) = u` for `g = −log θ`. {lean New.CMLattice.expSubst_smul_negLogTheta_sub_rescale_eq}
- Low coefficients of the exponent: for `n < q_p`, the coefficient `(q_p − π_p^n) g_n` of `q_p g(z) − g(π_p z)` has norm at most `|π_p|`. {lean New.CMLattice.norm_coeff_smul_negLogTheta_sub_rescale_le}
- The exponential keeps a divisor: if `v(c) ≥ 1/(p−1)`, `g(0) = 0` and `c` divides the coefficients of `g` below degree `l`, it divides those of `exp g − 1`. {lean New.norm_coeff_expSubst_sub_one_le}
- The size of `π_p`: `|π_p| ≤ p^{−1/(p−1)}`, as `p ≥ 3` (the prime `2` splits) and `v(π_p) ≥ 1/2`. {lean New.norm_piPrime_le_rpow}
- A triangular system: if `x = z² + ⋯` is integral below degree `l` and the coefficients of `R(x)` below `l` have norm at most `s`, so do the coefficients `R_i` with `2i < l`. {lean New.norm_coeff_le_of_aeval}
- The start of `x`: the series of `x = ℘(z + t) − ℘(t)` has no terms below degree two and coefficient `1` at `z²`. {lean New.CMLattice.X_sq_dvd_taylorVia_translatedX} {lean New.CMLattice.coeff_two_taylorVia_translatedX}
- Integral below degree `q_p`: a series in `𝒪[[y]]` has integral coefficients in the degrees below `q_p`. {lean New.CMLattice.norm_coeff_le_one_of_lt}
- The generator `y`: the series of `y` begins with `z` and generates `𝒪[[y]]`, which contains the integral multiples of its elements. {lean New.CMLattice.isSeriesGenerator_translatedY} {lean New.IsSeriesGenerator.smul_mem}

## Proof
1. Write `θ(π_p z) = θ(z)^{q_p} R(x(z))` with `R` a polynomial of degree less than `q_p/2`; the series `x` lies in `𝒪[[y]]`. {lean lines 228-233}
2. `R(x) = exp(q_p g(z) − g(π_p z))`. Below degree `q_p` the exponent's coefficients are divisible by `π_p`, and since `v(π_p) ≥ 1/(p−1)` so are those of `R(x) − 1`. {lean lines 234-239} {ai}
   The exponential is where a divisor could be lost, since `exp` has the denominators `n!`. A divisor `c` with `v(c) ≥ 1/(p−1)` survives, because `c^n/n!` is still divisible by `c`: Legendre's formula gives `v(n!) ≤ (n−1)/(p−1) ≤ (n−1) v(c)`, so `n v(c) − v(n!) ≥ v(c)`. Here `v(π_p)` is `1` for inert `p` and `1/2` for `p = d`, and `p ≥ 3`, so the condition holds.
3. Since `x = z² + ⋯` is integral below degree `q_p`, the system is triangular: `π_p` divides each coefficient `R_i` of `R − 1` with `2i < q_p`, which is all of them. {lean lines 240-244}
4. Put `H = π_p^{−1}(R − 1)(x)`. It lies in `𝒪[[y]]`, and `θ(π_p z) = θ(z)^{q_p}(1 + π_p H)`. {lean lines 245-253}

## About this proof
This is the Frobenius congruence of the theta function of a CM curve at a prime `p` that does not split in `K = ℚ(√−d)`: the quotient `θ(π_p z)/θ(z)^{q_p}` is `1` modulo `π_p 𝒪[[y]]`, with `q_p = p²` for inert `p` and `q_p = p` for `p = d`. The shape is that of a Frobenius lift: multiplication by `π_p`, an endomorphism of norm `q_p`, transforms `θ` into `θ^{q_p}` times a polynomial in `x`, and the polynomial is shown to be `1` modulo `π_p` from its logarithm, whose low coefficients `(q_p − π_p^n) g_n` are divisible. What makes the passage from the logarithm back to the series possible is that `π_p` is large enough `p`-adically for the exponential, `v(π_p) ≥ 1/(p − 1)`; the triangular shape of `x = z² + ⋯` then reads the divisibility off coefficient by coefficient. Its one user turns it into `q_p g(z) − g(π_p z) ∈ π_p 𝒪[[y]]` for `g = −log θ`; that this is the functional equation the exponent on one curve solves degree by degree is the reader's own remark.

## Not opened
- Why `θ(π_p z)/θ(z)^{q_p}` is a polynomial in `x` of degree below `q_p/2`.
- The divisibility of the low coefficients of `q_p g(z) − g(π_p z)`.
- The bound for the exponential, and the triangular system.
