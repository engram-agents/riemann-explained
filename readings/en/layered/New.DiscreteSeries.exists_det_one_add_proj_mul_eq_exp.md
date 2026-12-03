## What this proof uses
- Standing assumptions: a finite index set; square complex matrices `Q`, `A₁`, `A₂`, `A₃` on it, with their Frobenius norms; real numbers `δ` and `ζ`; `[Q, A] = Q A − A Q` is the commutator. {lean New.DiscreteSeries.exists_det_one_add_proj_mul_eq_exp}
- The hypotheses: `Q` is an orthogonal projection, that is `Qᴴ = Q = Q²`; `δ ≤ 1/20`; and `‖Aᵢ‖ ≤ δ` and `‖[Q, Aᵢ]‖ ≤ ζ` for `i = 1, 2, 3`. {lean New.DiscreteSeries.exists_det_one_add_proj_mul_eq_exp}
- The minor (8.1.56): `det(1 + Q (exp A₁ exp A₂ exp A₃ − 1))`. For an orthogonal projection `Q` it is the principal minor of `exp A₁ exp A₂ exp A₃` on the range of `Q`. {lean New.DiscreteSeries.expMinor}
- The cross sum (8.1.55): the sum of `tr(Q Aᵢ (1 − Q) Aⱼ)` over `i ≤ j`, with the terms `i = j` halved. {lean New.DiscreteSeries.crossTraceSum}
- The main terms (8.1.57): `tr(Q (A₁ + A₂ + A₃))` plus the cross sum, the terms of first and second order in the logarithm of the minor. {lean New.DiscreteSeries.logMinorQuadratic}
- The rest (8.1.58): `R`, the principal logarithm of the minor times `exp` of minus the main terms. For small `Aᵢ` it is the sum of the terms of order three and more in the logarithm of the minor. {lean New.DiscreteSeries.logMinorRemainder}
- The expansion (8.1.60): for an orthogonal projection `Q` and `‖Aᵢ‖ ≤ ρ ≤ 1/10`, the minor is `exp` of the main terms plus `R`. {lean New.DiscreteSeries.expMinor_eq_cexp_logMinorQuadratic_add_logMinorRemainder}
- Third order (8.1.61): under the same hypotheses, `|R| ≤ 216 ρ³`. {lean New.DiscreteSeries.norm_logMinorRemainder_le_of_norm_le}
- Commuting (8.1.64): if `Q` is idempotent and commutes with `A₁`, `A₂`, `A₃`, then `R = 0`. {lean New.DiscreteSeries.logMinorRemainder_eq_zero}
- Second order in the commutators (8.1.79): for an orthogonal projection `Q`, `0 < ζ < δ ≤ 1/20`, `‖Aᵢ‖ ≤ δ` and `‖[Q, Aᵢ]‖ ≤ ζ`, `|R| ≤ 216 (2δ)³ (ζ/δ)²`. {lean New.DiscreteSeries.norm_logMinorRemainder_le}

## Proof
1. As `δ ≤ 1/20 ≤ 1/10`, the expansion (8.1.60) with `ρ = δ` writes the minor as `exp(tr(Q (A₁ + A₂ + A₃)) + (cross sum) + R)`, so `r = R` will do once `|R| ≤ 10⁴ δ ζ²`. Also `δ ≥ ‖A₁‖ ≥ 0`. {lean lines 562-565}
2. If `δ ≤ ζ`, third order (8.1.61) with `ρ = δ` gives `|R| ≤ 216 δ · δ² ≤ 10⁴ δ ζ²`. {lean lines 566-572}
3. Otherwise `ζ < δ`, and `ζ ≥ ‖[Q, A₁]‖ ≥ 0`. If `ζ = 0`, every commutator `[Q, Aᵢ]` is `0`, so `Q` commutes with each `Aᵢ`; as `Q` is idempotent, `R = 0` (8.1.64). {lean lines 573-575}
4. If `0 < ζ < δ`, 8.1.79 gives `|R| ≤ 216 (2δ)³ (ζ/δ)² = 1728 δ ζ² ≤ 10⁴ δ ζ²`. {lean lines 576-581}

## About this proof
This expands the principal minor of a product of three exponentials, on the range of a projection `Q`, to second order: the exponent is the trace of first order plus the cross sum, and the rest `r` is of third order. The point is the shape of the error, `10⁴ δ ζ²`: only one of its three small factors is the size `δ` of the `Aᵢ`, the other two are the commutator bound `ζ`, so the error is small when the `Aᵢ` nearly commute with `Q`. The proof only sorts cases. When `δ ≤ ζ` the plain third-order bound already has this shape; when `ζ = 0` the rest vanishes; otherwise 8.1.79 gives the factor `(ζ/δ)²`. Its user, 8.1.195, applies it with `Q = k P kᴴ` to a principal minor of the conjugate of a reduced exponential.

## Not opened
- The proofs of 8.1.60, 8.1.61, 8.1.64 and 8.1.79.
- The principal logarithm and the Frobenius norm, beyond the words above.
