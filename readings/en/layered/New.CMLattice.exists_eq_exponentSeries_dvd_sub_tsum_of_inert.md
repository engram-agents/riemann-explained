## What this proof uses
- Standing assumptions: a CM curve `C` for `K = ℚ(√−d)`; a prime `p` inert in `K` (`χ_K(p) = −1`); `ϖ` in `ℂ_p` with `‖ϖ‖ = p^{−ρ_p}`; a series `Y` over the integers of `ℂ_p` with the formal parameter rescaled by `ϖ` equal to `ϖ Y`, and the coefficient of `X^n` in `Y` congruent modulo `π_p` to `1` if `n` is a power of `q_p`, else to `0`.
- The norm `q_p` of a prime of `K` above `p`: `p²` when `p` is inert, else `p`. {lean New.primeNorm}
- A non-split prime is odd, since `2` splits. {lean New.ne_two_of_chiK_ne_one}
- The exponent at an inert prime is `λ Y^{p+1}` modulo `p`: the exponent `Ξ₁ = −g^♭(ϖ z)/c_ϖ`, with `g^♭` the part of `−log θ` in degrees `≡ p + 1` mod `q_p − 1` and `c_ϖ = ϖ^{p+1}/p`, is the image in `ℂ_p` of a series `Ξ` with integral coefficients, and `Ξ ≡ λ Y^{p+1}` modulo `π_p`. {lean New.CMLattice.exists_seriesToCp_eq_exponentSeries_of_inert}
- Frobenius splits `Y^p Y`: if `Y ≡ Σ_j z^{p^{2j}}` modulo `π_p`, then `Y^p Y ≡ (Σ_{i odd} z^{p^i})(Σ_{i even} z^{p^i})`. {lean New.C_dvd_pow_sub_primePowerSeries_odd_mul_even}
- Congruences combine: if `F ≡ l G` and `G ≡ H` modulo `D`, then `F ≡ l H`. {lean New.dvd_sub_smul_of_dvd_sub}
- The product as couplings: for odd `p`, `l (Σ_{i odd} z^{p^i})(Σ_{i even} z^{p^i}) = Σ_{e odd} Σ_j l (z^{p^e} z)^{p^j}`. {lean New.hasSum_primePowerSeries_odd_mul_even}
- Its coefficient in degree `p + 1` is `1`. {lean New.coeff_primePowerSeries_odd_mul_even}
- The coefficient of `z^{p+1}` in `Ξ₁` has norm one at an inert prime. {lean New.CMLattice.norm_coeff_exponentSeries_eq_one}
- Units and norms: an integer of `ℂ_p` is a unit exactly when its norm is one, and a number congruent to a unit modulo `π_p` is a unit. {lean New.isUnit_integer_iff_norm_eq_one} {lean New.isUnit_of_piPrimeInt_dvd_sub}
- Coefficients: of the image in `ℂ_p`, and of a series divisible by a constant. {lean New.coeff_seriesToCp} {lean New.C_dvd_iff_dvd_coeff}
- A number of norm `p^r` is not zero. {lean New.ne_zero_of_norm_eq_rpow}

## Proof
1. `p` is odd, and the exponent `Ξ₁` (a rescaled part of `−log θ`) is the image of its integral version `Ξ`, with `Ξ ≡ λ Y^{p+1}` modulo `p`, where `ϖ Y` is the formal parameter rescaled by `ϖ`, in the variable `z`, and `λ` a constant (a unit, by step 4). {lean lines 633-637}
2. The coefficients of `Y` are `1` modulo `p` exactly at the powers of `q_p` (the norm of a prime above `p`), and `q_p = p²` as `p` is inert, so `Y ≡ Σ_j z^{p^{2j}}`; hence `Y^{p+1} = Y^p Y` is congruent to the product of the odd- and even-power series, and `Ξ ≡ λ` times it. {lean lines 638-643}
3. That product is the sum of the couplings `(z^{p^e} z)^{p^j}` over odd `e` and all `j`, which gives the congruence of the statement. {lean lines 644-645}
4. `λ` is a unit: modulo `p` it is the coefficient of `z^{p+1}` in `Ξ`, which has norm one. {lean lines 646-654}

## About this proof
This is where the odd exponents appear. Modulo `p` the scaled formal parameter is a Frobenius orbit, `Y ≡ Σ_j z^{p^{2j}}`, because the norm of a prime above an inert `p` is `p²`. Raising to the power `p` is additive modulo `p`, so `Y^p ≡ Σ_j z^{p^{2j+1}}`: the odd powers (the reader's own remark). Modulo `p`, the exponent of the one-curve theta function is `λ Y^{p+1} = λ Y^p Y`, a product of the odd-power series and the even-power series, and a lemma of its own rewrites that product as the sum of the couplings `(z^{p^e} z)^{p^j}` with `e` odd. And `λ` is a unit, because the coefficient of `z^{p+1}` has norm one. These odd `e` are the partner exponents at an inert prime, the exponents `e` at which `(1 − χ_K(p)^e)/2` equals `v(π_p) = 1`, and `0` at the others.

## Not opened
- Why the exponent is `λ Y^{p+1}` modulo `p` (the functional equation from the Frobenius congruence).
- Why the coefficient of `z^{p+1}` has norm one.
- The rearrangement of the product into couplings.
