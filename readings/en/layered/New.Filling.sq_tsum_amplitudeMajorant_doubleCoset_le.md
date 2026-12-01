## What this proof uses
- Standing assumptions: a CM field `E` with a primitive root of unity of order 5040 and `f` infinite places; admissible filling data `S` of shape `𝔰` over `E`, with prime `N`, level `M`, size parameter `b`, and `k` the rank of `X₀`; classes `c`, `c′`, a reduction `s`, a rank `j ≤ ϱ + 1` and a term `γ`. {lean New.Filling.sq_tsum_amplitudeMajorant_doubleCoset_le}
- The hypotheses: `γ` is over `(c, s, c′)` and has cell rank `j ≠ 0`; put `i = min ϱ j`. {lean New.Filling.sq_tsum_amplitudeMajorant_doubleCoset_le}
- The conclusion (4.5.461): the square of the sum of the cut majorants of the terms `δ` of the double coset `U⁰_c γ U⁰_c′` is at most `(ν #coord τ² (b^13/M²)^(i k f))² (N^f / minorGauge j c c′ γ)^k`, with `ν` the unipotent covolume, `#coord` the number of Bessel coordinates and `τ = tailScale`. {lean New.Filling.sq_tsum_amplitudeMajorant_doubleCoset_le} {lean New.Filling.unipotentCovolume} {lean New.Filling.BesselCoord} {lean New.Filling.tailScale}
- The cut majorant of `δ` for `(c, c′)`: the integral over `y` of the cutoffs of `c` at `y` and of `c′` at `δ⁻¹ y` against the norm of the cut Bessel kernel of `δ` at `y`. {lean New.Filling.amplitudeMajorant}
- The Schur integral of `(c, c′, δ)` with shift `i`: the integral over `y` of the boxed cutoff of `c` at `y`, the squared norm of the cut Bessel function at `y`, the boxed cutoff of `c′` at `δ⁻¹ y`, and over the infinite places `v` a volume ratio of the frame of `δ` at `y_v`, to the power `−(k + i)`. {lean New.Filling.schurIntegral}
- Cauchy–Schwarz (4.5.209): for any shift, the square of the cut majorant of `δ` for `(c, c′)` is at most the Schur integral of `(c, c′, δ)` times that of `(c′, c, δ⁻¹)`. {lean New.Filling.amplitudeMajorant_sq_le}
- Cauchy–Schwarz for integrals: for almost everywhere measurable `F`, `G` and any `H`, all with values in `[0, ∞]`, if `H² ≤ F G` at every point then `(∫ H)² ≤ ∫ F · ∫ G`. {lean New.sq_lintegral_le}
- From the lattice to an integral (4.5.460): for `γ` over `(c, s, c′)` of cell rank `j ≠ 0`, the Schur integrals of `(c, c′, δ)` with shift `i`, summed over `U⁰_c γ U⁰_c′`, are at most `ν #coord τ² (b^13/M²)^(i k f) (I(γ̂) / √(minorNorm j γ))^k` (next line). {lean New.Filling.tsum_schurIntegral_le}
- The translate: `γ̂ = h_c⁻¹ γ h_c′` is `γ` translated by the class representatives, and `I(γ̂)` is its isotropic-row index, a lattice index built from the first `j` rows of the frame products. {lean New.Filling.translateByClassReps} {lean New.Filling.isotropicRowsIndex}
- The minor gauge (4.5.94): for `γ` of cell rank `j`, `minorGauge j c c′ γ` is `N^f · minorNorm j γ` divided by `I(γ̂) I(γ̂⁻¹)`. {lean New.Filling.HasCellRank.minorGauge_eq} {lean New.Filling.minorGauge}
- Inverses (4.4.101, 4.5.84, 4.5.90): `γ⁻¹` is a term over `(c′, s⁻¹, c)`, it has cell rank `j`, and its minor norm is that of `γ`. {lean New.Filling.termsOver.inv} {lean New.Filling.HasCellRank.inv} {lean New.Filling.minorNorm_inv}
- Positivity: `ν > 0` (4.4.80), `b > 0` (4.4.194), and `minorNorm j γ > 0` for `γ` of cell rank `j` (4.5.83). {lean New.Filling.unipotentCovolume_pos} {lean New.Filling.b_pos} {lean New.Filling.HasCellRank.minorNorm_pos}

## Proof
1. A sum over the orbit is an integral for the counting measure, so Cauchy–Schwarz for integrals, with 4.5.209 at each `δ` for the shift `i`, bounds the square by the product of the sums over `δ` of the Schur integrals of `(c, c′, δ)` and of `(c′, c, δ⁻¹)`. {lean lines 883-895}
2. Inversion is injective and maps `U⁰_c γ U⁰_c′` into `U⁰_c′ γ⁻¹ U⁰_c`, so the second sum is at most the sum of the Schur integrals of `(c′, c, δ)` over `U⁰_c′ γ⁻¹ U⁰_c`. {lean lines 896-902}
3. Translated by the class representatives of `(c′, c)`, `γ⁻¹` becomes `γ̂⁻¹`. By the minor gauge (4.5.94), `N^f / minorGauge j c c′ γ = (I(γ̂) / √(minorNorm j γ)) (I(γ̂⁻¹) / √(minorNorm j γ))`. {lean lines 903-909}
4. Bound the first sum by 4.5.460 for `γ`, and the second by 4.5.460 for `γ⁻¹`, a term over `(c′, s⁻¹, c)` of cell rank `j` with the same minor norm. By step 3 the product of the two bounds is the claim. {lean lines 910-913}

## About this proof
This is Schur's test for one orbit: it bounds the square of the orbit sum of the cut majorants. Cauchy–Schwarz, first at each term and then over the orbit, splits the square into two sums of Schur integrals, one over the orbit of `γ` and, after inversion, one over the orbit of `γ⁻¹`. Each sum is bounded by passing from the lattice to an integral (4.5.460), at the cost of `ν #coord τ² (b^13/M²)^(i k f)` times a ratio `(I / √(minorNorm j γ))^k`. The two ratios, for `γ̂` and `γ̂⁻¹`, multiply to `(N^f / minorGauge j c c′ γ)^k` by the formula for the minor gauge. Its user turns this into the orbit bound at the maximal gauge (4.5.464).

## Not opened
- The proofs of 4.5.209, 4.5.460, 4.5.94 and of the inversion lemmas 4.4.101, 4.5.84 and 4.5.90.
- The definitions of the cutoffs, the cut Bessel kernel and function, the volume ratio, the isotropic-row index and the minor norm, beyond the words above.
