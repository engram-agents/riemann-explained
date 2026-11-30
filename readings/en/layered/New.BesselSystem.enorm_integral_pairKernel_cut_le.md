## What this proof uses
- Standing assumptions: a shape `𝔰` with `n` frame vectors; Bessel systems `X_v` with size parameter `b` and decay parameter `f`, one for each place `v` of a finite set, with tensor products `W` of their Bessel functions and `W♭` of their cuts; elements `γ_v` of `G₁` and radii `ρ_v`. {lean New.BesselSystem}
- The group `G₁`: the unitary group of the shape's hermitian form, made of `ϱ` hyperbolic planes, a positive space `X₀` and a vector `z` with `h(z, z) = −1`. {lean New.Shape.G₁}
- The hypotheses (4.3.63, 4.3.3): each `γ_v` has frame Gram matrix of positive Gram discriminant; some `y′` has `y′_v` and `γ_v⁻¹ y′_v` in the box of radius `ρ_v ≥ b^(6n + 2)`; and the weight `φ` is as on the next line. {lean New.RealPlace.gramDiscReal} {lean New.frameBox}
- Its weight: `φ` is measurable, of modulus at most `1`, invariant on the left under the fixer of the frame at every place, and `φ` times the cut pair kernel vanishes unless every place of the point is in its box.
- The conclusion (4.3.242, 4.3.64): `φ` times the cut pair kernel has compact support, and the Hilbert–Schmidt norm of its integral is at most the square root of the product over `v` of the squared pairing bounds of `X_v` at `(γ_v, ρ_v)`, plus the integral of `|φ|` times the norm of the difference of the full and the cut pair kernel. {lean New.BesselSystem.pairKernel} {lean New.pairingBoundSq}
- The two kernels (4.3.242, 4.3.235): the pair kernel of `γ` at `y` is the matrix of `W(y) ⊗ W(γ⁻¹ y)^*`, and the π-kernel of `γ` at `z` is that of `W(γ z) ⊗ W(z)^*`, cut or full. {lean New.BesselSystem.pairKernel} {lean New.BesselSystem.piKernel}
- The adjoint (4.3.243): the conjugate transpose of a matrix indexed by `I × I`, `I` finite, is a real-linear isometry for the Hilbert–Schmidt norm. {lean New.BesselSystem.adjointIsometry}
- The Gram discriminant (4.3.63): for a frame Gram matrix `Z` it is `|det Z|² − |D_ϱ|²`, `D_ϱ` the leading principal minor of order `ϱ`; and for `γ` in the unitary group of a form whose split form is hermitian and invertible (as at the real places), the frame Gram matrix of `γ⁻¹` is the conjugate transpose of that of `γ`. {lean New.RealPlace.gramDiscReal} {lean New.Filling.frameGram_inv}
- The squared pairing bound (4.3.64): an explicit number in `ρ`, the degree and the dimension of a Bessel system, the shape, and the Gram discriminant of `γ`; it depends on `γ` only through that discriminant. {lean New.pairingBoundSq}
- The bound for the π-kernel (4.3.241): under the same hypotheses with the π-kernel in place of the pair kernel, `φ` times the cut π-kernel has compact support, and the norm of its integral is at most the same square root plus the integral of `|φ|` times the norm of the difference of the full and the cut π-kernel. {lean New.BesselSystem.hasCompactSupport_and_enorm_integral_piKernel_le}

## Proof
1. With `T` the adjoint, the pair kernel of `γ` at `y` is `T` of the π-kernel of `γ⁻¹` at `y`, so `φ` times the cut pair kernel is `T` of `φ̄` times the cut π-kernel of `γ⁻¹`. {lean lines 251-257}
2. Each `γ_v⁻¹` has the Gram discriminant of `γ_v`: its frame Gram matrix is the conjugate transpose, with the same `|det|` and `|D_ϱ|`. {lean lines 258-261}
3. Apply the bound for the π-kernel to `γ⁻¹`, the point `γ⁻¹ y′` and the weight `φ̄`: the box conditions swap, the discriminants are positive by step 2, the other conditions on the weight pass to `φ̄`, and its box condition follows from that for `φ` by step 1, as `T` is injective. {lean lines 262-267}
4. `T` fixes `0`, so it keeps the compact support; it is a real-linear isometry commuting with the integral, and it takes the difference of the full and cut π-kernels of `γ⁻¹` to that of the pair kernels of `γ`. {lean lines 268-271}
5. The squared pairing bounds at `γ_v⁻¹` equal those at `γ_v` by step 2, and `|φ̄| = |φ|`, which turns the bound of step 3 into the claim. {lean lines 271-272}

## About this proof
This is the bound for one pairing of Bessel functions through the open cell, in the form that the open-cell estimate (4.5.513) applies. The kernel `W(y) ⊗ W(γ⁻¹ y)^*` is the adjoint of the kernel `W(γ⁻¹ y) ⊗ W(y)^*` of `γ⁻¹`, and the adjoint is an isometry, so the bound already proved for the second form (4.3.241) transfers once one checks that `γ⁻¹` meets the same hypotheses: its Gram discriminant is that of `γ`, and the box conditions on `y′` and `γ⁻¹ y′` trade places. The squared pairing bounds, which see `γ` only through that discriminant, are unchanged.

## Not opened
- The proof of the bound for the π-kernel (4.3.241).
- The definitions of the Bessel systems, their cuts, the frame and its Gram matrix, the boxes, the fixer of the frame and the squared pairing bounds, beyond the words above.
