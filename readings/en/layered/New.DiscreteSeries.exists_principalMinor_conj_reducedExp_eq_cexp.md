## What this proof uses
- Standing assumptions: a finite index set with signs `ε`, `J` the diagonal matrix of the signs, and an injective order `l` on the indices; `S` a set of indices on which `l` is smaller than on the other indices, and `P` the coordinate projection onto `S`. All norms of matrices are Frobenius norms. {lean New.DiscreteSeries.exists_principalMinor_conj_reducedExp_eq_cexp} {lean New.DiscreteSeries.coordProj}
- The reduced exponential (8.1.172): `ĝ = exp(−u) exp(Z) exp(−v)`, where `u` keeps the entries `(i, j)` of `Z` with equal signs and `l(i) < l(j)`, and `v` those with equal signs and `l(j) < l(i)`. {lean New.DiscreteSeries.reducedExp} {lean New.lowerMask}
- The hypotheses: `Z` lies in the Lie algebra of `U(J)`, that is `Zᴴ J + J Z = 0`, with `‖Z‖ ≤ δ ≤ 1/20`; `k` is unitary and block diagonal for `ε`, that is it commutes with `J`. {lean New.unitaryLie} {lean New.blockDiagAlg}
- The conclusion (8.1.195): for some `r` with `|r| ≤ 10⁵ δ (‖[P, Z]‖² + ‖[P, k]‖²)`, the principal minor on `S` of `kᴴ ĝ k` is `exp(tr(P Z) + ‖[P, Z]‖²/4 + r)`. {lean New.DiscreteSeries.exists_principalMinor_conj_reducedExp_eq_cexp} {lean New.principalMinor}
- The minor as a determinant (8.1.193): for unitary `k`, the principal minor on `S` of `kᴴ X k` is `det(1 + Q (X − 1))`, with `Q = k P kᴴ`. {lean New.DiscreteSeries.principalMinor_conj_eq_det}
- The expansion (8.1.80): for any orthogonal projection `Q`, `δ ≤ 1/20` and `A₁`, `A₂`, `A₃` with norms at most `δ` and commutators with `Q` of norm at most `ζ`, `det(1 + Q (exp A₁ exp A₂ exp A₃ − 1))` is the exponential of `tr(Q (A₁ + A₂ + A₃))` plus the cross sum at `Q` plus some `r₀` with `|r₀| ≤ 10⁴ δ ζ²`. {lean New.DiscreteSeries.exists_det_one_add_proj_mul_eq_exp}
- The cross sum (8.1.55) of `A₁`, `A₂`, `A₃` at a projection `Q`: the sum of `tr(Q Aᵢ (1 − Q) Aⱼ)` over `i ≤ j`, with the terms `i = j` halved. {lean New.DiscreteSeries.crossTraceSum}
- Masks: `P` is an orthogonal projection, and putting some entries of a matrix to `0` does not increase its norm (`norm_entryMask_le`). By 8.1.189, `‖[P, −u]‖` and `‖[P, −v]‖` are at most `‖[P, Z]‖`. {lean New.DiscreteSeries.isStarProjection_coordProj} {lean New.DiscreteSeries.norm_entryMask_le} {lean New.DiscreteSeries.norm_lie_coordProj_neg_lowerMask_le}
- Moving the projection (8.1.179, 8.1.180): for unitary `k` and an orthogonal projection `P`, `‖k P kᴴ − P‖ = ‖[P, k]‖`. If `‖A‖ ≤ δ`, then `‖[Q, A]‖ ≤ ‖[P, A]‖ + 2δ ‖Q − P‖`. {lean New.DiscreteSeries.norm_conj_sub_eq} {lean New.DiscreteSeries.norm_lie_le_add}
- The first-order term (8.1.182): for `l` injective, `‖Z‖ ≤ δ` and `k` unitary and block diagonal, `tr(k P kᴴ (−u + Z − v))` differs from `tr(P Z)` by at most `δ ‖[P, k]‖²`. {lean New.DiscreteSeries.norm_trace_conj_coordProj_mul_sub_le}
- The cross sum at `P` (8.1.192): as `l` is smaller on `S` and `Z` lies in the Lie algebra, the cross sum of `−u`, `Z`, `−v` at `P` is `‖[P, Z]‖²/4`. {lean New.DiscreteSeries.crossTraceSum_coordProj_eq}
- Moving the cross sum (8.1.187): for orthogonal projections `P`, `Q` and `A₁`, `A₂`, `A₃` of norm at most `δ` whose commutators with `P` and with `Q` have norm at most `ζ`, the cross sums at `Q` and at `P` differ by at most `18 δ ‖Q − P‖ ζ`. {lean New.DiscreteSeries.norm_crossTraceSum_sub_le}
- The arithmetic (8.1.194): for `δ`, `‖[P, k]‖`, `ζ ≥ 0` and `ζ ≤ ‖[P, Z]‖ + ‖[P, k]‖`, `δ ‖[P, k]‖² + 18 δ ‖[P, k]‖ ζ + 10⁴ δ ζ² ≤ 10⁵ δ (‖[P, Z]‖² + ‖[P, k]‖²)`. {lean New.DiscreteSeries.mul_sq_add_add_le_mul_sq_add_sq}

## Proof
1. `P` is an orthogonal projection. The plan is the expansion with `Q = k P kᴴ` in place of `P`, then a comparison of its two sums with their values at `P`. {lean lines 580-583}
2. Name `P`, `Q = k P kᴴ` and the two commutator norms `‖[P, Z]‖` and `‖[P, k]‖`. {lean lines 584-587}
3. Put `ζ = ‖[P, Z]‖ + 2δ ‖[P, k]‖`, `A₁ = −u` and `A₃ = −v`. By masks, `‖A₁‖ ≤ ‖Z‖ ≤ δ`. {lean lines 588-591}
4. Likewise `‖A₃‖ ≤ δ`, and by 8.1.189 `‖[P, A₁]‖` and `‖[P, A₃]‖` are at most `‖[P, Z]‖`. {lean lines 592-594}
5. `Q` is an orthogonal projection, as a conjugate of `P` by the unitary `k`, and `‖Q − P‖ = ‖[P, k]‖` by moving the projection. {lean lines 595-598}
6. `δ ≥ 0` and `‖[P, Z]‖ ≤ ζ`. Also `ζ ≤ ‖[P, Z]‖ + ‖[P, k]‖`, as `2δ ≤ 1`. {lean lines 599-601}
7. For `A` with `‖A‖ ≤ δ` and `‖[P, A]‖ ≤ ‖[P, Z]‖`, moving the projection and step 5 give `‖[Q, A]‖ ≤ ζ`. This holds for `A₁`, `Z` and `A₃`. {lean lines 602-604}
8. The expansion for `Q` and `A₁`, `Z`, `A₃`, with steps 3, 4 and 7, gives `det(1 + Q (exp A₁ exp Z exp A₃ − 1)) = exp(tr(Q (A₁ + Z + A₃)) + (cross sum at Q) + r₀)` with `|r₀| ≤ 10⁴ δ ζ²`. {lean lines 605-610}
9. By the first-order term, `tr(Q (A₁ + Z + A₃))` is within `δ ‖[P, k]‖²` of `tr(P Z)`. By the cross sum at `P`, the cross sum of `A₁`, `Z`, `A₃` at `P` is `‖[P, Z]‖²/4`. {lean lines 611-613}
10. By moving the cross sum, with commutator bounds `ζ` for `P` (steps 4 and 6) and for `Q` (step 7), the cross sums at `Q` and at `P` differ by at most `18 δ ‖[P, k]‖ ζ`. {lean lines 614-617}
11. Let `r` be the trace at `Q` minus `tr(P Z)`, plus the cross sum at `Q` minus that at `P`, plus `r₀`. As `exp A₁ exp Z exp A₃ = ĝ`, the minor as a determinant and steps 8 and 9 give the minor `exp(tr(P Z) + ‖[P, Z]‖²/4 + r)`. {lean lines 618-621}
12. So `|r| ≤ δ ‖[P, k]‖² + 18 δ ‖[P, k]‖ ζ + 10⁴ δ ζ²`, which the arithmetic, with step 6, bounds by `10⁵ δ (‖[P, Z]‖² + ‖[P, k]‖²)`. {lean lines 622-626}

## About this proof
This is the estimate for one principal minor of the conjugate `kᴴ ĝ k`, by a unitary, block-diagonal `k`, of the reduced exponential of a small `Z`: up to an error `r` in the exponent of size `δ` times the squared commutators of `P` with `Z` and `k`, the minor on `S` is `exp(tr(P Z) + ‖[P, Z]‖²/4)`. The work is in the expansion (8.1.80), which writes such a determinant for any orthogonal projection `Q` as the exponential of a trace, the cross sum and an error of size `δ ζ²`. This proof applies it with `Q = k P kᴴ` and moves the two sums back to `P`, costing `δ ‖[P, k]‖²` for the trace and `18 δ ‖[P, k]‖ ζ` for the cross sum. At `P` the cross sum is exactly `‖[P, Z]‖²/4` (8.1.192), where the Lie algebra and the hypothesis that `l` is smaller on `S` enter; the injectivity of `l` and the block-diagonality of `k` enter in the first-order term (8.1.182). Its user (8.1.204) multiplies these minors over the sets where a weight is at least a given integer.

A small example: two indices with signs `+1`, `−1`, `S` the first, `l(1) < l(2)`, `k = 1` and `Z` with zero diagonal and off-diagonal entries `η`, `η̄`, `η = 0.018 + 0.024i`, so `|η| = 0.03`. Each block has one entry, so `u = v = 0` and `ĝ = exp Z`. As `Z² = |η|² · 1`, the minor is `cosh 0.03 ≈ 1.00045003`. Here `tr(P Z) = 0`, `‖[P, Z]‖² = 2|η|² = 0.0018`, so `‖[P, Z]‖²/4 = 0.00045`. Then `r = log cosh 0.03 − 0.00045 ≈ −6.75·10⁻⁸`, close to `−|η|⁴/12`, the next term of `log cosh`. With `δ = ‖Z‖ ≈ 0.042`, the bound is about `7.6`.

## Not opened
- The proofs of 8.1.80, 8.1.179, 8.1.180, 8.1.182, 8.1.187, 8.1.189, 8.1.192, 8.1.193 and 8.1.194.
- The definitions of the Lie algebra of `U(J)`, the block diagonal matrices, the masks and the principal minor, beyond the words above.
