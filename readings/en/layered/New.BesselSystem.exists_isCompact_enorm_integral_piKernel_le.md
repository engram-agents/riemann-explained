## What this proof uses
- Standing assumptions: a shape `𝔰` with `n` frame vectors; Bessel systems `X_v` with size parameter `b` and decay parameter `f`, one for each place `v` of a finite set, with tensor product `W` of their Bessel functions; elements `γ_v` of `G₁` and radii `ρ_v`. {lean New.BesselSystem}
- The group `G₁`: the unitary group of the shape's hermitian form, made of `ϱ` hyperbolic planes, a positive space `X₀` and a vector of hermitian norm `−1`. {lean New.Shape.G₁}
- The hypotheses (4.3.63, 4.3.3): each `γ_v` has frame Gram matrix of positive Gram discriminant; some `y` has `y_v` and `γ_v⁻¹ y_v` in the box of radius `ρ_v ≥ b`; `φ` is measurable, of modulus at most `1`, and invariant on the left under the fixer of the frame at every place. {lean New.RealPlace.gramDiscReal} {lean New.frameBox}
- The conclusion (4.3.240): there are a compact set `C` and a point `u`, with every `u_v` in the fixer of the frame, such that `C` and `u` do what the next line says. {lean New.BesselSystem.exists_isCompact_enorm_integral_piKernel_le}
- Its two clauses: `C` contains every `z` with every `z_v` in its box and the Bessel length of `γ_v u_v z_v` at most `ρ_v`; and the integral over `C` of `φ` times the full π-kernel, both translated by `u`, has Hilbert–Schmidt norm at most the square root of the product over `v` of the squared pairing bounds (4.3.64) of `X_v` at `(γ_v, ρ_v)`. {lean New.pairingBoundSq}
- The π-kernel (4.3.235): at `z`, the matrix of `W(γ z) ⊗ W(z)^*`. {lean New.BesselSystem.piKernel}
- The open cell bound (4.3.234, 4.3.225): for one Bessel system, `γ` of positive Gram discriminant, `y` and `γ⁻¹ y` in the box of radius `ρ ≥ b`, there are a compact set `C`, a finite measure `ν`, a probability measure `P` on the fixer factors and a measurable map `g` from them into the fixer of the frame, as on the next line. {lean New.BesselSystem.exists_isOpenCellBound} {lean New.Shape.FixerFactors}
- Its properties (4.3.231): `ν` has mass at most the squared pairing bound; for bounded measurable `φ`, the mean over `P` of the squared Hilbert–Schmidt norm of `∫_C φ(z) W(γ g(p) z) ⊗ W(g(p) z)^*` is at most `∫ |φ|² dν`; and for almost every `p`, `C` contains every `z` in the box with Bessel length of `γ g(p) z` at most `ρ`. {lean New.BesselSystem.IsOpenCellBound}
- Contractions: for measures `P` on the parameters and `μ`, `λ` on the points, a finite family of kernels `k_i`, integrated against `μ`, is an `L²` contraction from `λ` to `P` when `∫ Σ_i |∫ φ(z) k_i(p, z) dμ(z)|² dP(p) ≤ ∫ |φ|² dλ` for every bounded measurable `φ`. {lean New.IsL2Contraction}
- Products of contractions: for σ-finite measures and measurable kernels integrable in the last variable, the products `∏_v k_v` of contractions, over the product measures, form a contraction. {lean New.IsL2Contraction.pi}
- The first moment method (Mathlib): for a probability measure, a measurable function to `[0, ∞]` is at most its integral at some point outside any given null set.
- Integrable on compact sets (4.3.239): for `φ` measurable and of modulus at most `1`, `φ` times the full or the cut π-kernel, both translated by a point, is integrable on every compact set. {lean New.BesselSystem.integrableOn_smul_piKernel}

## Proof
1. At each place the open cell bound gives `C_v`, `ν_v`, `P_v` and `g_v`; the `g_v` are measurable, the `P_v` probability measures and the `ν_v` finite, of mass at most the squared pairing bound. {lean lines 111-118}
2. Let `Q(p)` be the squared Hilbert–Schmidt norm of `∫ φ(z) ∏_v W(γ_v g_v(p_v) z_v) ⊗ W(g_v(p_v) z_v)^*` over `∏_v C_v`. {lean lines 119-124}
3. The contractions multiply: the mean of `Q` over `P = ∏_v P_v` is at most `∫ |φ|² dν`, with `ν = ∏_v ν_v`. {lean lines 125-128}
4. For almost every `p`, at every place `C_v` contains every `z` in the box with Bessel length of `γ_v g_v(p_v) z` at most `ρ_v`. {lean lines 129-131}
5. By the first moment method some `p` avoids the exceptional null set and has `Q(p)` at most the mean; let `u_v = g_v(p_v)`, in the fixer of the frame. {lean lines 132-137}
6. Take `C = ∏_v C_v`, compact; by steps 4 and 5 it contains every `z` of the first clause. {lean lines 138-140}
7. The squared norm of the integral over `C` of `φ(u z)` times the full π-kernel at `u z` is `Q(p)`, since `φ(u z) = φ(z)`, the integrand is integrable on `C` and the volume on `∏_v G₁` is the product of the volumes. {lean lines 141-147}
8. So it is at most `∫ |φ|² dν ≤ ν(all) = ∏_v ν_v(all) ≤` the product of the squared pairing bounds, as `|φ| ≤ 1`; take square roots. {lean lines 148-155}

## About this proof
This bounds one pairing of full Bessel functions through the open cell, at all the places at once. The work is in the open cell bound (4.3.234) at one place: averaged over random shifts by the fixer of the frame, the kernel `W(γ g z) ⊗ W(g z)^*` on a compact set is an `L²` contraction into a measure of mass at most the squared pairing bound. This proof multiplies these bounds over the places, picks by the first moment method one shift that is no worse than the average and that captures the points of small Bessel length, and drops `φ` to `1`. Its user is the bound for the cut kernel (4.3.241).

## Not opened
- The proof of the open cell bound (4.3.234) and of the product of contractions.
- The definitions of the Bessel systems, the frame and its fixer, the fixer factors and the pairing bounds, beyond the words above.
