## What this proof uses
- Standing assumptions: parameters `P`, a tower exponent `s`; a standard hermitian space `V` over `E_s`; a prime `p` with an embedding of `ℂ` in `ℂ_p`, not split in `K`; standard data `f` of level one on `V`; a complex number `c` with `|ιₚ(c)| ≤ 1`.
- Primes dividing `q₁` split in `K`, so a non-split `p` does not divide `q₁`. {lean New.Parameters.chiK_eq_one_of_dvd}
- The normal form of theta products: for every resolution of the identity by vectors integral above `p` and every `H` in the ring of integral series in the `y(u_j† z)`, the product of theta functions times `H` has the normal form, with `ϖ` and `λ_{ej}` independent of the resolution. {lean New.Parameters.exists_hasNormalForm}
- Standard data as theta products: for standard data at level one, the theta series at the scale `areaScale/cmPeriod`, read in `ℂ_p`, is a theta product over a resolution of the identity, with multiplicities, times an integral series; the finite images of the vectors are integral above `p`. {lean New.Parameters.exists_jetSeries_map_eq_thetaProd_pow_mul}
- The vectors of that resolution are integral above `p`: for `p ∤ q₁`, a vector whose finite image is integral above `p` is itself integral above `p`. {lean New.Parameters.isIntegralAbove_of_finiteImage_mem}
- The period factor is a unit at `p` when `p` does not divide `q₁`. {lean New.Parameters.norm_iota_periodFactor_eq_one}
- Rescaling: multiplying the scale of a theta series scales its variables, and this commutes with mapping coefficients to `ℂ_p`. {lean New.Space.jetSeries_mul_eq_rescale} {lean New.map_rescale}
- The normal form survives an integral rescaling, with `λ_{ej}` multiplied by `α^{(p^e+1)p^j}`. {lean New.HasNormalForm.rescale}

## Proof
1. As `p` is non-split it does not divide `q₁`; take `ϖ` and `λ` from the normal form of theta products. {lean lines 176-180}
2. Write the theta series of `f` as a theta product over a resolution `u` with multiplicities `m`, times an integral series `H`; the vectors `u_j` are integral above `p`. {lean lines 181-186}
3. The scale `c · jetScale` is the area scale over the CM period times `c · periodFactor`, which is `p`-integral. {lean lines 187-190}
4. So the series is the theta product times `H`, rescaled by a `p`-integral number, and it has the normal form. {lean lines 191-193}

## About this proof
This connects the theta series of standard data to the normal form of theta products. Standard data of level one are `p`-integral combinations of translates of the integral vacuum by points integral above `p`, and the development shows that their theta series is a theta product over a resolution of the identity `z = Σ_j m_j (u_j^† z) u_j`, times an integral series in the `y(u_j^† z)`. So the normal form of theta products applies, and with it the count. In this proof's own lines the only arithmetic input is that `p` does not divide `q₁`, which, with the previous lemma, makes the resolution vectors integral above `p` and the period factor a unit; it holds because primes dividing `q₁` split in `K`. In the proof, `ϖ` comes from the curve, while the `λ_{ej}` are the curve's constants multiplied by a power of `c · periodFactor`: they depend on the scale `c` but not on the datum `f`. The statement itself chooses `ϖ` and the `λ` after `f` and `c`.

## Not opened
- Writing standard data as a theta product over a resolution of the identity.
- The integrality of the resolution vectors and of the period factor.
