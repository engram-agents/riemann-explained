## What this proof uses
- Standing assumptions: a CM field `E` with a primitive root of unity of order 5040 and `f` infinite places; admissible filling data `S` of shape `𝔰` over `E`, with prime `N` (for the filling of admissible data, the data's `N`); a set `T` of rational elements; a rank `j ≤ ϱ + 1`; classes `c`, `c′`; a reduction `s`.
- The hypotheses: `T` is stable under the rational unipotent group on both sides (4.4.84); every element of `T` has cell rank `j` (4.4.160); `|𝗀(γ)| ≤ N^f · minorNorm j γ` for every `γ ∈ T`; and no element of `T` over `(c, s, c′)` has cell rank `0`. {lean New.Filling.IsStable} {lean New.Filling.HasCellRank}
- Cell rank `j`: the flags of the frame and of its image share vectors from the index `j` on, `D_j ≠ 0`, and `𝗀 = termDisc` is nonzero exactly when `j = ϱ + 1`; here `D_l` are the leading minors of the matrix of products of the frame with its image, and `|𝗀(γ)|` is the product of the `|𝗀(γ)|_v` over the infinite places (4.4.161). {lean New.Filling.HasCellRank} {lean New.Filling.termDiscNorm}
- The minor norm (4.5.75): `minorNorm j γ` is the absolute norm of `D_j`, divided by `N^(2f)` at the top rank `j = ϱ + 1`. {lean New.Filling.minorNorm}
- The conclusion: the norm of the cut amplitude sum (4.4.76) of `T` over `(c, s, c′)` (4.4.44) is at most the sum, over the `γ ∈ T` over `(c, s, c′)` that are near and the chosen element of their double coset `U⁰_c γ U⁰_c′` (4.5.80), of `ν · orbitBound j (maxGauge j c c′ γ)`, with `ν` the unipotent covolume (4.4.22). {lean New.Filling.amplitudeSum} {lean New.Filling.termsOver} {lean New.Filling.IsNearRepresentative} {lean New.Filling.orbitBound} {lean New.Filling.maxGauge} {lean New.Filling.unipotentCovolume}
- Here `U⁰_c` is the group of rational `u` in the Bessel unipotent group that fix every frame vector and have `h_c⁻¹ u h_c` in the principal congruence subgroup, `h_c` the class representative (4.4.46). {lean New.Filling.classUnipotent₀}
- Products of terms (4.4.100): a term over `(c, s, c′)` times a term over `(c′, s′, c″)` is a term over `(c, s s′, c″)`. {lean New.Filling.termsOver.mul}
- Amplitude and majorant (4.4.315): the norm of the amplitude of `γ` is at most its majorant (4.4.75), the integral of the norm of its integrand. {lean New.Filling.enorm_amplitude_le} {lean New.Filling.amplitudeMajorant}
- A nonzero majorant means near (4.5.519): if the cut majorant of `γ` over `c`, `c′` is nonzero, then `γ` is near: some archimedean point `y` has both `y` and `γ⁻¹ y` among the boxed points. {lean New.Filling.isNear_of_amplitudeMajorant_ne_zero}
- Near is kept (4.4.187): if `γ` is near, so is `u γ u′` for rational `u`, `u′` in the Bessel unipotent group that fix the frame. {lean New.Filling.IsNear.mul_of_mem_besselU0}
- One orbit (4.5.464): if `γ` is over `(c, s, c′)`, has cell rank `j ≠ 0` and `|𝗀(γ)| ≤ N^f · minorNorm j γ`, the cut majorants over the double coset `U⁰_c γ U⁰_c′` add up to at most `ν · orbitBound j (maxGauge j c c′ γ)`. {lean New.Filling.tsum_amplitudeMajorant_orbit_le}

## Proof
1. Let `X` be the set of `γ ∈ T` over `(c, s, c′)`. For each `γ` choose `u_γ ∈ U⁰_c` and `v_γ ∈ U⁰_c′` with `u_γ γ v_γ` the chosen element of the double coset `U⁰_c γ U⁰_c′`. {lean lines 597-602}
2. Write `γ̂ = u_γ γ v_γ`. It lies in `X`: in `T` as `T` is stable, and over `(c, s, c′)` as `u_γ` is over `(c, 1, c)` and `v_γ` over `(c′, 1, c′)` by the congruence condition of `U⁰_c`, `U⁰_c′`, and products multiply the reductions (4.4.100); so `γ ↦ γ̂` maps `X` to itself. {lean lines 603-611}
3. For `δ ∈ X`, the sum of the cut majorants over the `γ ∈ X` with `γ̂ = δ` is at most the summand at `δ`. If that sum is `0` there is nothing to show; otherwise some such `γ` has a nonzero majorant. {lean lines 612-619}
4. That `γ` is near (4.5.519), so `δ = γ̂` is near (4.4.187), and `δ` is the chosen element of its double coset, which is that of `γ`. As `γ` has cell rank `j` but not `0`, `j ≠ 0`. {lean lines 620-624}
5. Every `γ` with `γ̂ = δ` lies in `U⁰_c δ U⁰_c′`. As `δ ∈ X` has cell rank `j` and meets the bound, and `j ≠ 0`, the orbit bound (4.5.464) at `δ` bounds the sum of the majorants over that double coset by `ν · orbitBound j (maxGauge j c c′ δ)`. {lean lines 625-636}
6. The norm of the block is at most the sum of the norms of the amplitudes over `X`, hence of their majorants (4.4.315); group this sum by the value of `γ̂` and bound each group by step 3. {lean lines 637-641}

## About this proof
This is Schur's test for one block, at a cell rank `j` with no rank-`0` term over `(c, s, c′)`, so `j ≥ 1` whenever the block has a term, and where `|𝗀|` is at most the minor term `N^f · minorNorm j`. Each term is sent to the chosen element of its double coset under the frame-fixing unipotent groups, and the block is bounded orbit by orbit. A whole orbit counts only if one of its terms has a nonzero majorant; that term is near, so its chosen element is a near chosen term, and the orbit bound (4.5.464) gives its share. Its user is the block bound at every cell rank (4.5.521), which applies it where `|𝗀| ≤ N^f · minorNorm j`.

## Not opened
- The proof of the orbit bound (4.5.464).
- The definitions of the amplitude and its majorant, nearness, the boxed points, the orbit bound and the maximal gauge, beyond the words above.
