## What this proof uses
- Standing assumptions: a shape `𝔰` with `n` frame vectors; Bessel systems `X_v` with size parameter `b`, one for each place `v` of a finite set, with tensor products `W` of their Bessel functions and `W♭` of their cuts; elements `γ_v` and radii `ρ_v`. {lean New.BesselSystem}
- The hypotheses (4.3.63, 4.3.3): each `γ_v` has frame Gram matrix of positive Gram discriminant; some `y` has `y_v` and `γ_v⁻¹ y_v` in the box of radius `ρ_v ≥ b^(6n + 2)`, the points whose moved frame vectors all have norm at most `ρ_v`; and the weight `φ` is as on the next line. {lean New.RealPlace.gramDiscReal} {lean New.frameBox}
- Its weight: `φ` is measurable, of modulus at most `1`, invariant on the left under the fixer of the frame at every place, and `φ` times the cut π-kernel at `z` vanishes unless every `z_v` is in its box.
- The conclusion (4.3.241, 4.3.64): `φ` times the cut π-kernel has compact support, and the Hilbert–Schmidt norm of its integral is at most the root of the product over `v` of the pairing bounds of `X_v` at `(γ_v, ρ_v)`, plus the integral of `|φ|` times the norm of the difference of the full and the cut π-kernel. {lean New.BesselSystem.piKernel} {lean New.pairingBoundSq}
- The π-kernel (4.3.235): at `z`, the matrix of `W(γ z) ⊗ W(z)^*`, or of `W♭(γ z) ⊗ W♭(z)^*` for the cut one. {lean New.BesselSystem.piKernel}
- The size parameter (4.3.237): `b ≥ 1` for a Bessel system. {lean New.BesselSystem.one_le_b}
- The full bound on a compact set (4.3.240): under the hypotheses with `b ≤ ρ_v` in place of `b^(6n + 2) ≤ ρ_v`, and with no condition on where `φ` times the kernel vanishes, there are a compact set `C` and a point `u`, in the fixer of the frame at every place, as on the next line. {lean New.BesselSystem.exists_isCompact_enorm_integral_piKernel_le}
- Its set and bound: `C` contains every `z` with every `z_v` in its box and the Bessel length of `γ_v u_v z_v` at most `ρ_v`; and the integral over `C` of `φ` times the full π-kernel, both translated by `u`, has norm at most the root of the product of the pairing bounds. {lean New.BesselSystem.exists_isCompact_enorm_integral_piKernel_le}
- Bessel length (4.3.1): for `y`, the infimum of `‖s y‖ + 1` over the Bessel subgroup. {lean New.besselLength}
- In the cut (4.3.238, 4.3.62): where the cut π-kernel at `z` is not zero, every `γ_v z_v` has Bessel length at most `b^(6n + 2)`. {lean New.BesselSystem.inCut_of_piKernel_ne_zero} {lean New.InCut}
- The fixer keeps the frame (4.3.5): multiplying a point on the left by an element of the fixer does not change its frame vectors. {lean New.frameVector_mul_of_mem_besselFixer}
- Integrable on compact sets (4.3.239): for `φ` measurable and of modulus at most `1`, and for the full or the cut kernel, `φ` times the π-kernel, both translated by a point, is integrable on every compact set. {lean New.BesselSystem.integrableOn_smul_piKernel}

## Proof
1. As `b ≥ 1`, `b ≤ b^(6n + 2) ≤ ρ_v` at every place. {lean lines 180-181}
2. The full bound on a compact set gives `C` and `u`. {lean lines 182-183}
3. The cut integrand translated by `u` vanishes off `C`. Where it is not zero, the condition on the weight puts every `u_v z_v` in its box, hence every `z_v`, as `u_v` fixes the frame; and the cut gives `γ_v u_v z_v` Bessel length at most `b^(6n + 2) ≤ ρ_v`. {lean lines 184-192}
4. The full and the cut integrand, translated by `u`, are integrable on `C`. {lean lines 193-194}
5. The norm of the integral over `C` of their difference is at most the integral of `|φ|` times the norm of the difference of the full and the cut π-kernel, enlarging the domain from `C` to the whole group, the measure being invariant under left translation by `u`. {lean lines 195-199}
6. The cut integrand vanishes off the image of `C` under `z ↦ u z`, a compact set, so it has compact support. {lean lines 200-201}
7. By step 3 the integral of the cut integrand is its integral over `C` after translating by `u`; by step 4 this is the integral of the full one minus that of the difference, so its norm is at most the bound of step 2 plus that of step 5. {lean lines 202-208}

## About this proof
This bounds one pairing of Bessel functions through the open cell, for the kernel `W♭(γ z) ⊗ W♭(z)^*` of the cut Bessel functions. The work is in the full bound on a compact set (4.3.240), which bounds the full kernel on a compact set after a shift by the fixer of the frame. This proof only checks that the cut integrand, shifted the same way, lives on that compact set (the weight confines the point to the boxes, the cut bounds the Bessel length), and then compares cut with full there, the difference giving the error term. Its user is the same bound for the pair kernel `W♭(y) ⊗ W♭(γ⁻¹ y)^*` (4.3.244), its adjoint at `γ⁻¹`.

## Not opened
- The proofs of the full bound on a compact set (4.3.240), of the cut lemma (4.3.238) and of integrability (4.3.239).
- The definitions of the Bessel systems, their cuts, the frame and the fixer, and the pairing bounds, beyond the words above.
