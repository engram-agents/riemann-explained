## What this proof uses
- Primes dividing `q₁` split in `K`, so a non-split `p` does not divide `q₁`. {lean New.Parameters.chiK_eq_one_of_dvd}
- The normal form of theta products: for every resolution of the identity by vectors integral above `p` and every integral series `H`, the product of theta functions times `H` has the normal form, with `ϖ` and `λ_{ej}` independent of the resolution. {lean New.Parameters.exists_hasNormalForm}
- Standard data as theta products: the theta series of standard data equals a theta product over a resolution of the identity, with multiplicities, times an integral series. {lean New.Parameters.exists_jetSeries_map_eq_thetaProd_pow_mul}
- The vectors of that resolution are integral above `p` when `p` does not divide `q₁`. {lean New.Parameters.isIntegralAbove_of_finiteImage_mem}
- The period factor is a unit at `p` when `p` does not divide `q₁`. {lean New.Parameters.norm_iota_periodFactor_eq_one}
- Rescaling: multiplying the scale of a theta series scales its variables, and this commutes with mapping coefficients to `ℂ_p`. {lean New.Space.jetSeries_mul_eq_rescale} {lean New.map_rescale}
- The normal form survives an integral rescaling, with `λ_{ej}` multiplied by `α^{(p^e+1)p^j}`. {lean New.HasNormalForm.rescale}

## Proof
1. As `p` is non-split it does not divide `q₁`; take `ϖ` and `λ` from the normal form of theta products. {lean lines 176-180}
2. Write the theta series of `f` as a theta product over a resolution `u` with multiplicities `m`, times an integral series `H`; the vectors `u_j` are integral above `p`. {lean lines 181-186}
3. The scale `c · jetScale` is the area scale over the CM period times `c · periodFactor`, which is `p`-integral. {lean lines 187-190}
4. So the series is the theta product times `H`, rescaled by a `p`-integral number, and it has the normal form. {lean lines 191-193}

## About this proof
This connects the theta series that the lifts actually use to the normal form of theta products. Standard data are `p`-integral combinations of translates of the integral vacuum, and the development shows that their theta series is a theta product over a resolution of the identity `z = Σ_j m_j (u_j^† z) u_j`, times an integral series. So the normal form of theta products applies, and with it the count. The only arithmetic input here is that `p` does not divide `q₁`, which keeps the resolution vectors integral above `p` and the period factor a unit. That holds because primes dividing `q₁` split in `K`, so a non-split prime cannot divide it. The constants `ϖ` and `λ_{ej}` come from the curve alone, so one normal form serves every datum.

## Not opened
- Writing standard data as a theta product over a resolution of the identity.
- The integrality of the resolution vectors and of the period factor.
