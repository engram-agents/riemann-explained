## What this proof uses
- Standing assumptions: a prime `d ≡ 7 mod 8`, `K = ℚ(√−d)` and a CM lattice `C` for `K`; a prime `p` with a fixed `p`-adic place `ι_p : ℂ → ℂ_p`; `𝒪` the valuation ring of `ℂ_p`, and "integral" means with coefficients in `𝒪`. {lean New.CMLattice.exists_scaled_formalParam} {lean New.valRingCp} {lean New.seriesToCp}
- The numbers of `p`: `q_p` is `p²` if `(p/d) = −1` and `p` otherwise, so a power of `p` above `1`; `π_p` is `√−d` if `p = d` and `p` otherwise, read in `𝒪` through `ι_p`. {lean New.primeNorm} {lean New.piPrime} {lean New.piPrimeInt} {lean New.exists_primeNorm_eq_pow} {lean New.one_lt_primeNorm}
- In `𝒪`, `π_p` is not zero, has `|π_p| < 1`, is not a unit and divides `p`. {lean New.piPrime_ne_zero} {lean New.norm_piPrime_lt_one} {lean New.not_isUnit_piPrimeInt} {lean New.piPrimeInt_dvd_natCast} {lean New.coe_piPrimeInt}
- The exponent `ρ_p`: `1/(p − 1)`, `1/(p² − 1)` or `1/(2p − 2)` for `p` split, inert or ramified in `K`. {lean New.varpiValuation}
- The formal parameter: `T` is the part in degrees `≡ 1` mod `q_p − 1` of the `p`-adic Taylor series of the translated `y` of `C`, and `T = z + ⋯`. {lean New.CMLattice.formalParam} {lean New.CMLattice.constantCoeff_formalParam} {lean New.CMLattice.coeff_one_formalParam}
- The conclusion: some `ϖ ∈ ℂ_p` with `|ϖ| = p^(−ρ_p)` and some integral `Y` have `T(ϖ z) = ϖ Y`, `Y − Y^(q_p) ≡ z` modulo `π_p`, and each coefficient of `Y` congruent modulo `π_p` to that of `∑_{j ≥ 0} z^(q_p^j)`. {lean New.CMLattice.exists_scaled_formalParam}
- Multiplication by `π_p`: `T(π_p z) = g(T)` for an integral `g = π_p z + b₁ z^(q_p) + ∑_{i ≥ 2} b_i z^(1 + i(q_p − 1))` with `b₁` a unit. {lean New.CMLattice.exists_rescale_piPrime_formalParam_eq}
- The size of `ϖ`: if `ϖ^(q_p − 1) = π_p u` with `u` a unit of `𝒪`, then `|ϖ| = p^(−ρ_p)`. {lean New.norm_eq_rpow_neg_varpiValuation_of_pow_eq}
- Normalizing `g`: for `m ≠ 0`, `π ≠ 0` in `𝒪`, an integral `g = π z + b₁ z^(1 + m) + ∑_{i ≥ 2} b_i z^(1 + im)` with `b₁` a unit, and `ϖ^m = −π/b₁`, `g(ϖ z) = ϖ π (z − z^(1 + m) + π E)` for an integral `E` of order at least `2`. {lean New.exists_rescale_eq_smul_X_sub_X_pow}
- Integrality from the equation: for `0 < |π| < 1`, `q > 1` and `E` integral of order at least `2`, a series `Y′ = z + ⋯` over `ℂ_p` with `Y′(π z) = π (Y′ − Y′^q + π E(Y′))` is integral, and `Y′ − Y′^q ≡ z` modulo `π`. {lean New.exists_seriesToCp_eq_of_rescale_eq}
- Solving modulo `π`: if `π` is a non-unit dividing `p`, `q` is a positive power of `p`, `S(0) = 0` and `S − S^q ≡ z` modulo `π`, then each coefficient of `S` is congruent modulo `π` to that of `∑_j z^(q^j)`. {lean New.dvd_coeff_sub_of_C_dvd_sub_pow_sub_X}
- Series rules: `f(c z)` keeps the constant term and commutes with scalar multiples of `f`; substituting `η` into `f(c z)` is substituting `c η` into `f`; and for `F(0) = 0`, `f(F)` at `c z` is `f(F(c z))`. {lean New.constantCoeff_rescale} {lean New.rescale_smul} {lean New.subst_rescale_eq_subst_smul} {lean New.rescale_subst}

## Proof
1. `T` has constant term `0`, and `q_p = 1 + (q_p − 1)` as `q_p > 1`. {lean lines 229-231}
2. Write `T(π_p z) = g(T)` and, as `ℂ_p` is algebraically closed, take `ϖ` with `ϖ^(q_p − 1) = −π_p/b₁`, so `|ϖ| = p^(−ρ_p)` and `ϖ ≠ 0`. Normalizing `g` gives `g(ϖ z) = ϖ π_p (z − z^(q_p) + π_p E)` with `E` integral of order at least `2`. {lean lines 232-247}
3. Let `Y′ = T(ϖ z)/ϖ`, so `T(ϖ z) = ϖ Y′` and `Y′ = z + ⋯`. {lean lines 248-252}
   1. `ϖ Y′(π_p z) = T(π_p ϖ z) = g(ϖ Y′)`, which by the normalized `g` is `ϖ π_p (Y′ − Y′^(q_p) + π_p E(Y′))`. {lean lines 253-260}
   2. Integrality from the equation, with `π = π_p` and `q = q_p`, makes `Y′` an integral `Y`, with `Y(0) = 0` and `Y − Y^(q_p) ≡ z` modulo `π_p`; with this `ϖ` the first three parts hold. {lean lines 261-265}
   3. As `q_p` is a positive power of `p`, solving modulo `π_p` gives the last part. {lean lines 266-269}

## About this proof
`T(π_p z) = g(T)` is, in Lubin–Tate's terms, multiplication by `π_p` on the formal parameter. Scaling by a root `ϖ` of `ϖ^(q_p − 1) = −π_p/b₁` makes `g(ϖ z)/ϖ` equal to `π_p (z − z^(q_p))` up to a term `π_p² E`, so `Y = T(ϖ z)/ϖ` satisfies `Y(π_p z) = π_p (Y − Y^(q_p) + π_p E(Y))`. That equation forces `Y` to be integral, and, divided by `π_p`, it reads `Y − Y^(q_p) ≡ z` modulo `π_p`, as `Y(π_p z)/π_p ≡ z` modulo `π_p`. Since `π_p` divides `p` and `q_p` is a power of `p`, raising to the power `q_p` is additive modulo `π_p`, and `∑_j z^(q_p^j)` solves this equation; it is the only solution with constant term `0`, since a solution equals `z` plus its own `q_p`-th power, which fixes each coefficient from the lower ones. For example, for `p = d = 7`: `q_p = 7`, `π_p = √−7`, `ρ_p = 1/12`, and `|ϖ| = 7^(−1/12)` matches `|ϖ^6| = |√−7| = 7^(−1/2)`; modulo `√−7`, `S = z + z⁷ + z⁴⁹ + ⋯` has `S⁷ = z⁷ + z⁴⁹ + ⋯`, so `S − S⁷ = z`. Its users include the exponent sums 2.3.60 and the bound 2.5.18 on the coefficients of `T`.

## Not opened
- The proofs of multiplication by `π_p`, of normalizing `g`, of the size of `ϖ`, of integrality from the equation and of solving modulo `π`.
- The definitions of the CM lattice, its translated `y`, the `p`-adic place and the Taylor series, beyond the words above.
