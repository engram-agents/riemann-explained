## What this proof uses
- Standing assumptions: a shape `𝔰` with `ϱ` hyperbolic planes, `n = ϱ + 1` frame vectors and `G₁` the unitary group of the whole space, which has rank `r`; `|X₀|` the rank of the summand `X₀`; `𝖴` the Bessel unipotent group in `G₁`. {lean New.Floors.RealPlaceSizes.haarRatio_ne_zero_and_groupMeasure_eq_smul} {lean New.Shape.G₁} {lean New.Shape.n} {lean New.Shape.r} {lean New.Shape.k}
- Sizes (`RealPlaceSizes`): for a box radius `ρ`, an exponent `s` and a base `b`: `ρ = b^(6n+2) ≥ 8r`, `b ≥ 2`, `|X₀| = s + 3n + 6 ≥ n⁷`, `s > 10⁹n³` and `ϱ ≥ 10⁸`. {lean New.Floors.RealPlaceSizes}
- The place datum at `ℂ` and its measures: `𝖬 = groupMeasure` is the convolution, over the floors `0, …, ϱ + 1`, of each floor's Heisenberg measure with its floor measure `θ_l`; `quotientMeasureFrom 0 = θ_(ϱ+1) ∗ ⋯ ∗ θ_0` convolves the floor measures alone. {lean New.Floors.RealPlaceSizes.complexData} {lean New.Floors.PlaceData.groupMeasure} {lean New.Floors.PlaceData.quotientMeasureFrom}
- The constant `c = haarRatio`: a number in `[0, ∞]`, chosen so that `𝖬` is `c` times the Haar measure of `G₁`, which exists because `𝖬` is invariant under right translation. {lean New.Floors.RealPlaceSizes.haarRatio}
- Volumes: `volU(j)`, the product over `i < j` of `2π^(i+1)/i!`, is the volume of the unitary group `U(j)` in the metric of its chart, and it is positive. {lean New.volU} {lean New.volU_pos}
- Nonzero (4.7.118): the convolution of the Heisenberg and floor measures over any run of floors of a place datum, `𝖬` among them, is not the zero measure. {lean New.Floors.PlaceData.partialGroupMeasure_ne_zero}
- The ratio (4.7.335): with the sizes, `𝖬` is `c` times the Haar measure of `G₁`. {lean New.Floors.RealPlaceSizes.groupMeasure_eq_haarRatio_smul}
- The bound (4.7.336): with the sizes, `c ≤ volU(r)/volU(|X₀|)`. {lean New.Floors.RealPlaceSizes.haarRatio_le}
- The quotient (4.7.337): with the sizes, for measurable `f : G₁ → [0, ∞]` with `f(u g) = f(g)` for `u ∈ 𝖴`, the integral of `f` against `quotientMeasureFrom 0` is `c` times its integral over `𝖴\G₁`, that is against Haar measure weighted by a cutoff for `𝖴`. {lean New.Floors.RealPlaceSizes.lintegral_quotientMeasureFrom_eq_haarRatio_mul} {lean New.besselQuotMeasure}
- The conclusion (4.7.338): with the sizes, `c` is neither `0` nor `∞`, `𝖬` is `c` times Haar measure, the quotient identity of 4.7.337 holds, and `(volU(|X₀|)/volU(r)) · c ≤ 1`. {lean New.Floors.RealPlaceSizes.haarRatio_ne_zero_and_groupMeasure_eq_smul}

## Proof
1. The ratio gives `𝖬 = c` times Haar measure. {lean lines 565-566}
2. If `c = 0`, then `𝖬` is the zero measure, against 4.7.118; so `c ≠ 0`. {lean lines 567-568}
3. The bound makes `c` finite; step 1 and the quotient give the second and third parts. {lean lines 569-570}
4. `volU(|X₀|) > 0`. {lean lines 571-571}
5. `volU(r) > 0`. {lean lines 572-572}
6. By the bound, `(volU(|X₀|)/volU(r)) · c` is at most `(volU(|X₀|)/volU(r)) · (volU(r)/volU(|X₀|)) = 1`, the two volumes being positive. {lean lines 573-578}

## About this proof
This collects what the later estimates need about `c`, the number that converts the measure `𝖬` of the floors at the complex place into Haar measure on `G₁`. The constant comes from uniqueness of Haar measure: `𝖬` is invariant under right translation, so it is a multiple `c` of Haar measure. It is not `0`, because `𝖬` is not. It is finite, because it is at most `volU(r)/volU(|X₀|)`: the image of `𝖬` under inversion is at most `volU(r)/volU(|X₀|)` times Haar measure, and the bound (4.7.336) passes this to `c` because Haar measure is invariant under inversion, by comparing the measures of a ball. The last part only multiplies the bound by its reciprocal. The quotient identity (4.7.337) is what lets an integral against the floor measures be read as an integral over `𝖴\G₁`. Its users are 4.7.394, 4.7.403, 4.7.405, 4.7.414, 4.7.420, 4.7.429, 4.7.430 and 4.7.339.

## Not opened
- The proofs of the ratio, the bound and the quotient identity: the right invariance of `𝖬`, the inversion and the ball, and the unfolding along `𝖴`.
- The definitions of the shape, the place datum at `ℂ`, its floors, the Heisenberg and floor measures, the volumes `volU`, the cutoff and the measure on `𝖴\G₁`, beyond the words above.
