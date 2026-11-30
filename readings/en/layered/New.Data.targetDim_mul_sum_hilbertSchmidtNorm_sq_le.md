## What this proof uses
- Standing assumptions: admissible data `D`, with the scale `b`, the rank `r` and the finite group `𝖦` of the data; `𝖦` acts on the forms on `Y₀` of principal level by the principal representation, an element acting through an integral lift with the given reductions.
- The group: `𝖦 = ∏ GL_r(𝔽_w)`, over the chosen places `w` above the two level primes, with `𝔽_w` the residue field at `w`. {lean New.Data.chosenGL}
- The scaled Poincaré map `L`: the Poincaré map times its scale, in coordinates of the source forms, whose standard inner product serves as that of the source; `L*` is its adjoint, and `‖·‖` the Hilbert–Schmidt norm. {lean New.Data.scaledPoincare} {lean New.hilbertSchmidtNorm}
- The dimension of the target: the complex dimension of the space of target forms, the good forms on `Y₀`. {lean New.Data.targetDim}
- The dimension `D_X` of the source: the number of classes times the number of index tuples of the Bessel systems. {lean New.Filling.sourceDim}
- The degree `deg`: the product over the infinite places of the degrees of the local Bessel systems. It is positive. {lean New.Filling.besselDegree} {lean New.Filling.besselDegree_pos}
- The mass `mass_l` of the genus of the standard lattice of rank `l`: the sum of `1/#(Γ ∩ g K₀ g⁻¹)` over the classes `Γ g K₀`. It is positive. {lean New.mass} {lean New.mass_pos}
- The main second moment: `D_X² / (deg · mass_l)`, with `l` the size of the index set of the Bessel systems' shape. {lean New.Filling.mainSecondMoment}
- The row index set of the data has `r` elements. {lean New.Data.card_rowIndex}
- Dimension of the target: the dimension of the target is at most `#𝖦 · deg · mass_r`. {lean New.Data.targetDim_le_card_mul_besselDegree_mul_mass}
- The second moment: the sum over `s ∈ 𝖦` of `‖L* s L‖²` is at most `(1 + 9/b⁴)` times the main second moment. {lean New.Data.sum_hilbertSchmidtNorm_scaledPoincare_sq_le}

## Proof
1. Multiply the two bounds: the dimension of the target is at most `#𝖦 · deg · mass_r`, and the sum of `‖L* s L‖²` is at most `(1 + 9/b⁴)` times the main second moment; the sum and the first bound are non-negative. {lean lines 293-300}
2. The main second moment is `D_X²/(deg · mass_r)`, its shape having `r` rows; since `deg` and `mass_r` are positive, the factor `deg · mass_r` cancels and leaves `#𝖦 (1 + 9/b⁴) D_X²`. {lean lines 301-303}

## About this proof
This is the second moment in the form the spreading theorem (4.1.63) starts from: the dimension of the target times the sum over `𝖦` of `‖L* s L‖²` is at most `#𝖦 (1 + 9/b⁴) D_X²`. The second moment alone (4.1.59) is bounded by a main term `D_X²/(deg · mass_r)` that involves the degree of the Bessel systems and a mass. The bound for the dimension of the target (4.1.44) carries exactly the factor `deg · mass_r`, so the product of the two is free of both. The proof is that multiplication and the cancellation.

## Not opened
- The proofs of the bound for the dimension of the target (4.1.44) and of the second moment (4.1.59).
- The definitions of the Poincaré map and its scale, the target forms, the Bessel systems and the principal representation, beyond the words above.
