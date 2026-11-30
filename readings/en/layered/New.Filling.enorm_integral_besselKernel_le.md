## What this proof uses
- Standing assumptions: a CM field `E` with a primitive root of unity of order 5040; admissible filling data `S` of shape `𝔰` over `E`, with size parameter `b`, box radius `ρ_box` (4.4.47) and `n = ϱ + 1` the number of vectors in the frame; a rational element `γ`. {lean New.Filling.frameBoxRadius}
- The hypotheses: `γ` is near (4.4.162), and `𝗀(γ) ≠ 0` (4.4.24); the weight `ω` satisfies the conditions of the next line; `ε ≥ 0`, and `ε²` bounds the product over the infinite places of the bounds for the squared local pairings (4.3.64). {lean New.Filling.IsNear} {lean New.Filling.termDisc} {lean New.pairingBoundSq}
- The weight: `ω ≤ 1` is measurable, left invariant under the fixer of the frame at every place, and zero at points where some place is in the cut (4.3.62) but not in the box (4.3.3). {lean New.InCut} {lean New.frameBox}
- The conclusion: the integral of `ω` times the cut Bessel kernel of `γ` (4.4.55) has norm at most `ε` plus the integral of `ω` times the norm of the difference of the full and the cut kernel. {lean New.Filling.besselKernel}
- Near (4.4.162, 4.5.36): some point `y₀` has `y₀` and `γ⁻¹ y₀` both boxed, that is, reduced and in the cut at every place; boxed points lie in the box (4.5.45). {lean New.Filling.boxedPoints} {lean New.Filling.mem_frameBox_of_mem_boxedPoints}
- The frame discriminant (4.4.179): at each infinite place the real Gram discriminant of the frame of `γ` is positive when `𝗀(γ) ≠ 0`. {lean New.Filling.gramDiscReal_realFrameGram_ratToInf}
- In the cut (4.5.205): where the cut kernel of `γ` is nonzero at `y`, both `y` and `γ⁻¹ y` are in the cut at every place. {lean New.Filling.inCut_of_besselKernel_ne_zero}
- One pairing (4.3.244): for Bessel systems at each place, frames of positive Gram discriminant, a point `y′` with `y′` and `γ⁻¹ y′` in the boxes of radius at least `b^(6n + 2)`, and a weight `φ` as on the next line, the bound of the line after holds. {lean New.BesselSystem.enorm_integral_pairKernel_cut_le}
- Its weight: `φ` is measurable, of modulus at most `1`, left invariant under the fixer of the frame, and `φ` times the cut kernel vanishes unless every place of the point is in its box. {lean New.BesselSystem.enorm_integral_pairKernel_cut_le}
- Its bound: the integral of `φ` times the cut kernel has norm at most the root of the product of the bounds for the squared local pairings, plus the integral of `‖φ‖` times the norm of the difference of the full and the cut kernel. {lean New.BesselSystem.enorm_integral_pairKernel_cut_le}

## Proof
1. Take `y₀` with `y₀` and `γ⁻¹ y₀` boxed, as `γ` is near; the kernels of `γ` are the pair kernels of the Bessel systems at `γ`. {lean lines 337-342}
2. At every place the frame discriminant is positive, as `𝗀(γ) ≠ 0` (4.4.179), and the box radius is at least `b^(6n + 2)`. {lean lines 343-347}
3. Let `φ` be `ω` as a complex weight; it is measurable, of modulus at most `1`, invariant under the fixer, and `‖φ‖ ≤ ω`. {lean lines 348-357}
4. Where `φ` times the cut kernel is nonzero, `ω ≠ 0` and the point is in the cut at every place (4.5.205), so it is in the box by the condition on `ω`. {lean lines 358-366}
5. One pairing (4.3.244) bounds the integral by the root of the product of the pairing bounds, at most `ε` as `ε ≥ 0` and `ε²` bounds that product, plus the integral of `‖φ‖ ≤ ω` times the norm of the difference. {lean lines 367-377}

## About this proof
This is the open-cell estimate for a single term: when the discriminant `𝗀(γ)` is nonzero, the integral of a weight against the cut Bessel kernel of `γ` is at most an explicit product of local pairing bounds, plus the cost of the cut. The proof checks the hypotheses of the pairing bound for Bessel systems (4.3.244): the frame of `γ` is nondegenerate at every place, a near point puts `y₀` and `γ⁻¹ y₀` in the boxes, and the weight vanishes outside the boxes wherever the cut kernel lives. Its user is the bound for a block in the open cell (4.5.518).

## Not opened
- The proofs of one pairing (4.3.244), of the frame discriminant (4.4.179) and of the cut condition (4.5.205).
- The definitions of the Bessel systems and kernels, the cut, the box, the fixer of the frame and the pairing bounds, beyond the words above.
