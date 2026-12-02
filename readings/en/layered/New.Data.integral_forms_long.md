## What this proof uses

- Standing assumptions: the data `D` with scales `b`, `x₁`, `m`, `k`, `t`, `f`, `a`; the target forms, of dimension `d_T`, with the lifts `Θ_ξ` for the `m`-fold twists `ξ` (`Θ_1` untwisted); `Z(ξ) = det(Θ_ξ* Θ_ξ)`; `ι` runs over pairs of a prime `l` and an isomorphism `ℂ ≃ ℚ̄_l`; `E = f a (log b)^4` is the error, `M` the main amount.
- Index at most δ: there are `δ_l ≥ 0` with `∑ δ_l log l ≤ δ`, the sum over primes, such that for every `ι` over `l` some matrix over `𝒪_ι` carries the family into the vectors integral at `ι` with loss `δ_l`; the matrix does not depend on the twist. {lean IndexLe}
- Covolume at most c: for every automorphism `σ` of `ℂ` the Gram determinant of the conjugates `σ Θ_1 y_i` has absolute value at most `e^c`. {lean CovolumeLe}
- Height at most c, for a family of complex numbers `y_ι`: there are `H ≠ 0`, a real `h_∞` and reals `h_l ≥ 0` with `|σ H| ≤ e^{h_∞}` for every automorphism `σ` of `ℂ`, `|H y_ι|_ι ≤ l^{h_l}` for every `ι` over `l`, and `h_∞ + ∑ h_l log l ≤ c` over every finite set of primes. {lean HeightLe}
- Small ratios, for a family of twists `ξ_ι`: the norm of the modulus of `ξ_ι` is prime to `l`, and for `1 ≤ j ≤ m` the `j`-th powers of `ξ_ι` and their inverses have, for every ramified pair, inverse ratios of L-values of height at most `x₁`. {lean HasSmallRatios}
- Single lifts at good twists: there is a family of `m`-fold twists `ξ_ι` with small ratios such that for `1 ≤ j ≤ m` the family `Z_j(1) / Z_j(ξ_ι^j)` has height at most `d_T (E/m - k A)`, where `A` is the direction amount and `M = m k A`. {lean exists_hasSmallRatios_heightLe_liftDeterminant_div}
- Auxiliary forms, the scalars: there are an integer `e` and numbers `γ(ϑ) ≠ 0`, one for each `m`-fold twist `ϑ`, with `γ(1) = 1` and `|γ(ϑ)|` equal to the norm of the modulus of `ϑ` to the power `e/2` times `m^2` turn ratios of `ϑ`. {lean exists_span_isAuxiliaryForm_eq_top}
- Auxiliary forms, the span: for these `γ` the target forms are spanned by the auxiliary forms, the forms `y` for which each `γ(ϑ) Θ_ϑ y` is integral at the primes not dividing the norm of the modulus of `ϑ` and every conjugate of `Θ_1 y` has squared norm at most `exp(2 x₁^2 b^2)`. {lean exists_span_isAuxiliaryForm_eq_top}
- The cost of the scalar: for a family `ξ_ι` with small ratios and an integer `e`, the inverse of the norm of the modulus of `ξ_ι` to the power `e/2` times its `m^2` turn ratios has height at most `m^2 t x₁`. {lean HasSmallRatios.heightLe_inv_rpow_mul_prod_turnRatio}
- The inverse ratio: if `ξ_ι` has small ratios and, for `1 ≤ j ≤ m`, `Z_j(1) / Z_j(ξ_ι^j)` has height at most `d_T (E/m - k A)`, then `Z(1) / Z(ξ_ι)` has height at most `d_T (b + E - M)`. {lean heightLe_chainDeterminant_one_div}
- A twist for each prime, the setting: a twisted lattice with injective lifts, a basis `y_1, …, y_n, z_1, …, z_{n'}`, twists `ξ_ι` allowed at the prime of `ι`, and scalars `γ(ξ) ≠ 0` with `γ(ξ) Θ_ξ z_i` integral at every `ι` over `l` for `ξ` allowed at `l`. {lean covolume_add_index_nonneg}
- A twist for each prime, the bound: if moreover `y` has covolume at most `c` and index at most `δ`, every conjugate of `Θ_1 z_i` has squared norm at most `e^{b_short}`, and the families `|γ(ξ_ι)|^{-2}` and `Z(1) / Z(ξ_ι)` have heights at most `b_denom` and `b_volume`, then `c + 2 δ + n' (b_short + b_denom) + b_volume ≥ 0`. {lean covolume_add_index_nonneg}
- The cost of completing a family to a basis: if `n ≥ (1 - 4/b^2) d_T` and `d_T = n + n'`, then `n' (2 x₁^2 b^2 + b) ≤ d_T b`. {lean mul_completion_cost_le}

## Proof

1. Take twists `ξ_ι`, one for each `ι`, with small ratios and with `Z_j(1) / Z_j(ξ_ι^j)` of height at most `d_T (E/m - k A)` for `1 ≤ j ≤ m`. {lean lines 219-219}
2. Complete `y` to a basis `y_1, …, y_n, z_1, …, z_{n'}` of the target forms, where each `z_i` is auxiliary for scalars `γ`. {lean lines 220-228} {ai}
   What the completion is for. The theorem is about `y`, which spans almost all of the target but not all of it. The lower bound of step 5 needs a basis, because it is a statement about a determinant. The missing `n'` vectors are taken from forms about which enough is known: integral after scaling by `γ`, and short. Each costs a fixed amount, and step 6 shows that the total is small because `n'` is at most `4 d_T / b^2`.
   1. The auxiliary forms span the target forms, so `y` extends to a basis by `n'` of them, with `d_T = n + n'`. {lean lines 220-222}
   2. Each `γ(ϑ) Θ_ϑ z_i` is integral at every `ι` over a prime `l` that does not divide the norm of the modulus of `ϑ`. {lean lines 223-225}
   3. Every conjugate of `Θ_1 z_i` has squared norm at most `exp(2 x₁^2 b^2)`. {lean lines 226-228}
3. The family `|γ(ξ_ι)|^{-2}` has height at most `b`: the cost of the scalar gives `m^2 t x₁` for `|γ|^{-1}`, squaring doubles it, and `2 m^2 t x₁ ≤ b` by the scales of the data. {lean lines 229-234} {ai}
   What is being priced. The scalar `γ` is what makes the lifts of the auxiliary forms integral, and its absolute value is a power of the norm of the modulus times `m^2` turn ratios. The cost of the scalar gives height at most `m^2 t x₁` for the inverse, so `2 m^2 t x₁` for the inverse square, and the scales of the data give `2 m^2 t x₁ ≤ b`. The Lean comment at this step counts `|γ|^{-2}` as a power of the norm of the modulus times `2 m^2 t` inverse ratios of Hecke values.
4. The family `Z(1) / Z(ξ_ι)` has height at most `d_T (b + E - M)`. {lean lines 235-238} {ai}
   Where the main amount enters. This is the step at which `M` enters the proof. It comes from the single lifts of step 1: each of the `m` single lifts contributes `d_T (E/m - k A)`, so together `d_T (E - M)`, and `M = m k A`.
5. A twist for each prime, applied to the basis of step 2 with the bounds of steps 2, 3 and 4, gives `c + 2 δ + n' (2 x₁^2 b^2 + b) + d_T (b + E - M) ≥ 0`. {lean lines 239-242} {ai}
   Why a lower bound exists. Our reading, not in the Lean text: a Liouville-type step. The Gram determinant of the basis is nonzero, and by the product formula a nonzero algebraic number cannot be both small at every infinite place and very divisible at the finite places. Covolume and the shortness of the auxiliary forms bound its size at infinity, on the untwisted lifts; index, scalar and ratio of volumes bound its divisibility at the finite places, on the twisted lifts, one twist per prime. This is allowed because the multiplier `H` in the definition of height does not depend on `ι`; `y_ι` may.
6. Since `n' (2 x₁^2 b^2 + b) ≤ d_T b` and `b ≤ E`, this gives `c + 2 δ ≥ d_T (M - 3 E)`. {lean lines 243-248}
   1. By the cost of completing a family to a basis, `n' (2 x₁^2 b^2 + b) ≤ d_T b`. {lean lines 243-244}
   2. The scales of the data give `b ≤ E`, so `d_T b ≤ d_T E`. {lean lines 245-247}
   3. So `c + 2 δ ≥ -d_T b - d_T (b + E - M) ≥ d_T (M - 3 E)`. {lean lines 248-248}

## About this proof

The theorem says that a family of target forms that spans almost all of the target cannot have both a small covolume and a small index: `c + 2 δ` is at least `d_T (M - 3 E)`. The repository's title for it is "integral forms are long".

In the main inequality it is the lower bound. The upper bounds on the covolume and the index of a suitable family come from Theorems A and B, and the main amount `M` appears on both sides and cancels there. Here `M` enters once, in step 4.

The proof itself is short: it assembles four inputs and one piece of arithmetic. Our reading, not stated in the Lean text: the depth is in the inputs. They are the existence of twists with small ratios for which the single lifts are controlled (step 1), the auxiliary forms (step 2), and the lower bound for a twisted lattice with a twist for each prime (step 5), which rests on the product formula. The file on heights cites Gaudron, Pentes des fibrés vectoriels adéliques sur un corps global, 2006, and Bombieri–Gubler, Heights in Diophantine Geometry, chapter 1, 2006.

## Not opened

- The proofs of the four inputs: single lifts at good twists, auxiliary forms, the inverse ratio, and a twist for each prime (their statements and comments were read).
- The bodies of the definitions of index and covolume (their comments were read; the body of the definition of height was read).
- The definitions of a twisted lattice, an `m`-fold twist, the turn ratios, the direction amount and the scales of the data, and the result that gives the inequalities between the scales (`2 m^2 t x₁ ≤ b` and `b ≤ E`).
- That `D.logB` is `log b`: taken from the repository's comments, which write `log⁴ b`.
