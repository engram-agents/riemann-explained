## What this proof uses
- Standing assumptions: an admissible filling `S` over a CM field `E` that contains a primitive `5040`-th root of unity, with `b = S.b ≥ 1000`; `k` the rank of `X₀` and `f` the number of infinite places of `E`. {lean New.Filling} {lean New.HasPrimitiveRoot5040} {lean New.Filling.IsAdmissible}
- Blocks: the block `A_T(c, s, c')` of a set `T` of rational elements sums the amplitudes of its elements over the classes `c`, `c'` and the reduction `s`, for the full Bessel function or its cut. {lean New.Filling.amplitudeSum}
- Moments: `𝖤(A, Ω)` is `ν⁻²` times the sum of `‖A(c, s, c')‖²` over the classes and `s ∈ Ω`, `ν` the unipotent covolume; the link moment of `T` sums, with no `ν⁻²`, the squared norms of the cut blocks of the elements of `T` with each link. {lean New.Filling.secondMoment} {lean New.Filling.linkSecondMoment} {lean New.Filling.unipotentCovolume} {lean New.link}
- The identity moment: `R̄₀` is the reduction of the Bessel subgroup, and `𝒟_id` is `|R̄₀|` times the number of pairs of a class and a coordinate. {lean New.Shape.Form.besselS} {lean New.Filling.reducedImage} {lean New.Filling.identitySecondMoment}
- Avoiding the scalar cosets: no `s ∈ Ω` lies in a coset `ζ R̄₀` for an integral `ζ ≠ 1` of `E` with `ζ ζ̄ = 1`. {lean New.Filling.AvoidsScalarCosets} {lean New.Filling.InScalarCoset}
- The remaining terms `Γ*`: the `γ` with nonzero discriminant `gr(γ)`, and those with agreeing characters and `gr(γ) = 0` that move the span of `e₁, …, e_ϱ`. {lean New.Filling.remainingTerms} {lean New.Filling.termDisc}
- Off the Bessel subgroup (4.4.610): if `Ω` avoids the scalar cosets and `s ∈ Ω`, the terms off the Bessel subgroup and the terms of `Γ*` have the same blocks at `s`, for either function. {lean New.Filling.AvoidsScalarCosets.amplitudeSum_compl_besselS_eq}
- One link (4.5.608): if `w ≥ 0` and the link moment over `Ω` of the terms with nonzero discriminant is at most `w ν²`, the moment of the cut blocks of `Γ*` is at most `w + b^(−kf) 𝒟_id`. {lean New.Filling.secondMoment_remainingTerms_le}
- The cut (4.5.510): for any set `U`, the moment of the difference of its full and cut blocks is at most `b⁻⁴⁰ 𝒟_id`. {lean New.Filling.secondMoment_sub_cut_le}
- Minkowski (4.5.507): `√𝖤(A + B, Ω) ≤ √𝖤(A, Ω) + √𝖤(B, Ω)`. {lean New.Filling.sqrt_secondMoment_add_le}
- Also: `kf ≥ 40` (4.4.601), `𝒟_id ≥ 0` (4.4.197), and the square root of a sum of two non-negative reals is at most the sum of their square roots (4.4.582). {lean New.Filling.forty_le_k_mul_numInfPlaces} {lean New.Filling.identitySecondMoment_nonneg} {lean New.sqrt_add_le_sqrt_add_sqrt}

## Proof
1. `b ≥ 1000` and `𝒟_id ≥ 0`; write `Γ*` for the remaining terms. {lean lines 565-568}
2. Over `Ω` the blocks off the Bessel subgroup are those of `Γ*` (4.4.610), so it is the moment of the full blocks of `Γ*` to bound; and `√(b⁻⁴⁰ 𝒟_id) = b⁻²⁰ √𝒟_id`. {lean lines 569-576}
3. Split the full blocks of `Γ*` into their cut blocks and the difference. {lean lines 577-592}
   1. One link with `w = C` bounds the moment of the cut blocks by `C + b^(−kf) 𝒟_id ≤ C + b⁻⁴⁰ 𝒟_id`, as `kf ≥ 40` and `b ≥ 1`.
   2. `2 b⁻⁵ ≤ 1`, as `b ≥ 1000`.
   3. By Minkowski, the square root of the moment of the full blocks is at most that of the difference plus that of the cut blocks.
   4. The cut bounds the first by `b⁻²⁰ √𝒟_id`; by step 3.1, the square root of a sum (4.4.582) and step 2, the second is at most `√C + b⁻²⁰ √𝒟_id`; the sum `√C + 2 b⁻⁵ · b⁻¹⁵ √𝒟_id` is at most `√C + b⁻¹⁵ √𝒟_id` by step 3.2.

## About this proof
This is the expansion of the squares. The terms in the Bessel subgroup give the operator `r_ψ(s)` and the terms off it give `P_s − r_ψ(s)`, so the result bounds the second moment of `P_s − r_ψ(s)` over `Ω`. Over a set `Ω` that avoids the scalar cosets, the terms off the Bessel subgroup have the same blocks at each `s ∈ Ω` as the remaining terms `Γ*` (4.4.610). Expanding the square of a block of `Γ*` gives pairs of terms: the pairs with the same link give `C`, and the other pairs at most `b^(−kf) 𝒟_id` (4.5.608). Both bounds are for the cut Bessel function; passing to the full function costs another `b⁻²⁰ √𝒟_id` (4.5.510), and Minkowski adds the two. The factor `2` from the two `b⁻²⁰` terms is absorbed by `b⁻⁵`, so the result is stated with `b⁻¹⁵`. For example, with `C = 0` the moment off the Bessel subgroup is at most `b⁻³⁰ 𝒟_id`. Its users are 4.4.615, the second moment near the Bessel subgroup, and 4.4.625 and 4.4.626, the bounds over fixers: in 4.4.625 the link sums are small because each `s` in the fixer meets at the `f` chosen places above `p₀`, and 4.4.626 takes `C` from the energy estimate (4.6.221).

## Not opened
- The proofs of 4.4.610, 4.5.608, 4.5.510 and 4.5.507.
- The definitions of the amplitudes, the cut Bessel function, the classes, the reductions, the links and the discriminant `gr`, beyond the words above.
