## What this proof uses
- Standing assumptions: a shape `𝔰` with `ϱ` hyperbolic planes, `n = ϱ + 1` frame vectors and `G₁` the unitary group of the whole space, which has rank `r`; `|X₀|` the rank of the summand `X₀`. {lean New.Floors.RealPlaceSizes.haarRatio_le} {lean New.Shape.G₁} {lean New.Shape.n} {lean New.Shape.r} {lean New.Shape.k}
- Sizes (`RealPlaceSizes`): for a box radius `ρ`, a natural exponent `s` and a base `b`: `ρ = b^(6n+2) ≥ 8r`, `b ≥ 2`, `|X₀| = s + 3n + 6 ≥ n⁷`, `s > 10⁹n³` and `ϱ ≥ 10⁸`. {lean New.Floors.RealPlaceSizes}
- The place datum at `ℂ` and its measure: `𝖬 = groupMeasure` is the convolution, over the floors `0, …, ϱ + 1`, of each floor's Heisenberg measure with its floor measure. {lean New.Floors.RealPlaceSizes.complexData} {lean New.Floors.PlaceData.groupMeasure}
- The constant `c = haarRatio`: a number in `[0, ∞]`, chosen so that `𝖬` is `c` times the Haar measure of `G₁`, which exists because `𝖬` is invariant under right translation. {lean New.Floors.RealPlaceSizes.haarRatio}
- Volumes: `volU(j)`, the product over `i < j` of `2π^(i+1)/i!`, is the volume of the unitary group `U(j)` in the metric of its chart. {lean New.volU}
- The ratio (4.7.335): with the sizes, `𝖬` is `c` times the Haar measure of `G₁`. {lean New.Floors.RealPlaceSizes.groupMeasure_eq_haarRatio_smul}
- Inversion (4.7.334): with the sizes, the image of `𝖬` under `g ↦ g⁻¹` is at most `volU(r)/volU(|X₀|)` times the Haar measure of `G₁`. {lean New.Floors.RealPlaceSizes.inv_groupMeasure_le}
- Inversion invariance: the Haar measure of `G₁` is invariant under `g ↦ g⁻¹`.
- Norm sets: for every `T`, the elements of `G₁` of operator norm at most `T` form a compact set. {lean New.isCompact_U_norm_le}
- Sublevel sets: for a continuous `f` on `G₁` and a measure positive on nonempty open sets, `{g : f(g) ≤ R}` has nonzero measure when `f(1) < R`. {lean New.measure_sublevel_ne_zero}
- The conclusion (4.7.336): with the sizes, `c ≤ volU(r)/volU(|X₀|)`. {lean New.Floors.RealPlaceSizes.haarRatio_le}

## Proof
1. The Haar measure of `G₁` is invariant under `g ↦ g⁻¹`, so by the ratio the image of `𝖬` under inversion is `c` times Haar measure. {lean lines 503-506}
2. With inversion, `c` times Haar measure is at most `volU(r)/volU(|X₀|)` times Haar measure. {lean lines 507-509}
3. Let `B` be the set of `g ∈ G₁` of operator norm at most `2`. It has nonzero Haar measure by sublevel sets, as Haar measure is positive on nonempty open sets and the identity has norm below `2`, and finite Haar measure, as it is compact by norm sets. {lean lines 510-512}
4. Evaluating step 2 on `B` gives `c · vol(B) ≤ volU(r)/volU(|X₀|) · vol(B)`, and dividing by `vol(B)`, neither `0` nor `∞`, gives `c ≤ volU(r)/volU(|X₀|)`. {lean lines 513-515}

## About this proof
The bound on `c` is read off from the bound on the inverted measure (4.7.334). As Haar measure is invariant under inversion, inverting `𝖬 = c · Haar` changes nothing on the right, so the two measures `c · Haar` and `volU(r)/volU(|X₀|) · Haar` compare. Two multiples of one measure compare as numbers once they are tested on a set whose measure is neither `0` nor `∞`; the elements of `G₁` of operator norm at most `2` form such a set, as they contain a neighbourhood of the identity and are compact. Its user, 4.7.338, uses the bound to show that `c` is finite and that `(volU(|X₀|)/volU(r)) · c ≤ 1`.

## Not opened
- The proofs of inversion (4.7.334), the ratio (4.7.335), norm sets and sublevel sets, and three facts about the Haar measure of `G₁` that the proof uses without a named lemma: it is invariant under inversion, positive on nonempty open sets and finite on compact sets.
- The definitions of the shape, the place datum at `ℂ`, its floors, the Heisenberg and floor measures and the volumes `volU`, beyond the words above.
