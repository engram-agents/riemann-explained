## What this proof uses
- Standing assumptions: a CM field `E` with a primitive root of unity of order 5040 and `f` infinite places; filling data `S` of shape `𝔰` over `E` (`ϱ + 1` its top cell rank, `k + 1` its middle block), admissible, with size parameter `b`; a set `T` of rational elements; classes `c`, `c′`; a reduction `s`.
- The hypotheses: `T` is stable under the rational unipotent group on both sides (4.4.84), and `𝗀(γ) ≠ 0` for every `γ ∈ T`, with `𝗀 = termDisc` (4.4.24). {lean New.Filling.IsStable} {lean New.Filling.termDisc}
- The conclusion: the norm of the cut amplitude sum (4.4.76) of `T` over `(c, s, c′)` is at most the sum of the next line, over the `γ ∈ T` over `(c, s, c′)` (4.4.44) that are near and the chosen element of their double coset `U⁰_c γ U⁰_c′` (4.5.80). {lean New.Filling.amplitudeSum} {lean New.Filling.termsOver} {lean New.Filling.IsNearRepresentative}
- Its summand: `ν · orbitBound(ϱ + 1, |𝗀(γ)|)` (4.5.262), with `ν` the unipotent covolume (4.4.22) and `|𝗀(γ)|` the product of the `|𝗀(γ)|_v` over the infinite places (4.4.161). {lean New.Filling.orbitBound} {lean New.Filling.unipotentCovolume} {lean New.Filling.termDiscNorm}
- Reduced points (4.4.297, 4.4.52, 4.4.53): the indicator `ω` of the reduced points is a partition of unity in boxes for every class. {lean New.Filling.isBoxPartitionOfUnity_reducedIndicator} {lean New.Filling.reducedIndicator} {lean New.Filling.IsBoxPartitionOfUnity}
- One weight per orbit (4.5.517): for a partition of unity in boxes `ω` for `c`, stable `T` with `𝗀 ≠ 0` and a choice `ρ` of a representative in each double coset `U⁰_c γ U_c′` (with `U_c′`, not `U⁰_c′`), the sum of `ω(u y)` over the pairs `(u, u′)` in `U_c × U_c′` for which `u γ u′⁻¹` is the chosen representative is `1`, for every `γ ∈ T` and every `y`. {lean New.Filling.tsum_representative_weight_eq_one}
- Sums through a cutoff (4.4.383): for stable `T` and a measurable weight `φ` with sum `1` on each orbit, the integrals of `φ` against the cut kernel, over the `γ ∈ T` over `(c, s, c′)`, sum to the cut block, and the integrals of `φ` times the norm of the difference of the full and the cut kernel add up to at most `ν b^(−k³ f) / 2`. {lean New.Filling.hasSum_amplitudeSum_of_cutoff}
- The open cell (4.5.513): for `γ` near with `𝗀(γ) ≠ 0`, a weight `ω` as on the next line, and `ε ≥ 0` whose square bounds the product of the bounds for the squared local pairings, the integral of `ω` times the cut kernel has norm at most `ε` plus the integral of `ω` times the norm of the difference of the full and the cut kernel. {lean New.Filling.enorm_integral_besselKernel_le}
- Its weight: `ω ≤ 1` is measurable, invariant under the fixer of the frame, and zero at points where some place is in the cut but not in the box. {lean New.Filling.enorm_integral_besselKernel_le}
- Integral discriminant (4.5.515): `𝗀(γ)` is an algebraic integer for rational `γ` over `(c, s, c′)`; being nonzero, `|𝗀(γ)| ≥ 1`. {lean New.Filling.isIntegral_termDisc} {lean New.one_le_prod_norm_Φ}
- Pairing bounds (4.5.275): if `|𝗀(γ)| ≥ 1`, the product of the bounds for the squared local pairings is at most `(ν σ / 2)²`, with `σ = orbitBound(ϱ + 1, |𝗀(γ)|)`. {lean New.Filling.prod_pairingBoundSq_le}
- The cut is cheap (4.5.268): for `γ` near with `|𝗀(γ)| ≥ 1`, `orbitBound(ϱ + 1, |𝗀(γ)|) ≥ b^(−k³ f)`. {lean New.Filling.IsNear.inv_pow_le_orbitBound}
- No chosen near element (4.5.516): if no element `δ` of `U⁰_c γ U_c′` is near and the chosen element of `U⁰_c δ U⁰_c′`, the cut kernel of `γ` vanishes at every reduced point. {lean New.Filling.toReal_smul_besselKernel_eq_zero}

## Proof
1. Take `ω` the indicator of the reduced points, a partition of unity in boxes (4.4.297); so it is measurable, at most `1`, invariant under the fixer of the frame, and zero where some place is in the cut but not in the box. {lean lines 491-496}
2. In each double coset `U⁰_c γ U_c′` choose a representative `ρ`, one that is near and chosen in its `U⁰_c γ U⁰_c′` when there is one, and weight `γ` by `ω` if `γ` is its representative, by `0` otherwise; the weight sums to `1` on each orbit (4.5.517). {lean lines 497-509}
3. Through this weight the integrals against the cut kernel sum to the cut block, and removing the cut costs at most `ν b^(−k³ f) / 2` in all (4.4.383); so the block is at most the sum of the norms of the integrals. {lean lines 510-519}
4. Only representatives count; for them the weight is `ω`. {lean lines 520-526}
5. If `γ` is near and chosen, `|𝗀(γ)| ≥ 1` (4.5.515), and with `ε = ν σ / 2` the open cell (4.5.513, 4.5.275) bounds its integral by `ε` plus its share of the cut, at most `ν b^(−k³ f) / 2 ≤ ε` (4.5.268); in all `ν σ`. {lean lines 527-544}
6. Otherwise no element of its double coset is near and chosen, as the representative was taken maximal, and the integrand vanishes (4.5.516). {lean lines 545-551}

## About this proof
This is the bound for a block of terms in the open cell, where `𝗀 ≠ 0`. Each double coset of the unipotent groups contributes through one chosen term, weighted by the indicator of the reduced points. For a near chosen term, `𝗀` is a nonzero algebraic integer, so `|𝗀| ≥ 1`. The open-cell estimate then bounds its integral by half of `ν · orbitBound(ϱ + 1, |𝗀|)`, and the cost of the cut is at most the other half. The other terms contribute nothing. Its user is the orbit bound at every cell rank (4.5.521).

## Not opened
- The proofs of the open-cell estimate (4.5.513), the pairing bounds (4.5.275), the sum through a cutoff (4.4.383) and the weight per orbit (4.5.517).
- The definitions of the cut and full Bessel kernels, the boxes, the reduced points, nearness and the orbit bound, beyond the words above.
