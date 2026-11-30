## What this proof uses
- Standing assumptions: an admissible filling `S` over a CM field `E` with Weil data, which include a primitive `5040`-th root of unity; `b = S.b ≥ 1000`; `k` the rank of `X₀`; a set of `a` chosen places above the first level prime `p₀`, with a nonzero vector of the span of the frame given at each, modulo the place or its conjugate.
- The residue group: the product of the `GL` over the residue fields at the chosen places; `s` runs over it. {lean New.Filling.ResidueGL}
- The moments: `‖P_s‖²` is the second moment at `s` of the full amplitude sum, and `𝒟_main`, `𝒟_id` are the main and identity second moments. {lean New.Filling.secondMoment} {lean New.Filling.mainSecondMoment}
- Open elements: `s` is open if at some chosen place above `p₀` the leading principal minors of size less than `ϱ + 1`, the number of frame vectors, of the matrix of products of the frame with its image under `s` are all nonzero. {lean New.Filling.IsOpenElement}
- The fixer: the elements that fix the given vector, modulo the place or its conjugate, at every place of the set. {lean New.Filling.fixer}
- Scalar cosets hold no open element (4.4.596): an element of `ζ R̄₀`, `R̄₀` the reduction of the Bessel subgroup, is not open, since at every chosen place every leading minor of size `1` vanishes. {lean New.Filling.InScalarCoset.not_isOpenElement} {lean New.Filling.inScalarCoset_one}
- Bessel terms (4.4.618): over a set disjoint from `R̄₀`, all terms and the terms off the Bessel subgroup have the same second moment. {lean New.Filling.secondMoment_univ_eq_secondMoment_compl_besselS}
- The square expansion (4.4.611): if `Ω` avoids the cosets `ζ R̄₀` for integral `ζ ∈ E` with `ζ ζ̄ = 1`, `ζ ≠ 1`, and the link moments over `Ω` of the terms with nonzero discriminant add up to at most `C ≥ 0` times the squared unipotent covolume, then the moment over `Ω` of the terms off the Bessel subgroup has square root at most `C^(1/2) + b⁻¹⁵ 𝒟_id^(1/2)`. {lean New.Filling.sqrt_secondMoment_compl_besselS_le}
- The energy estimate (4.6.221): over the open `s` that fix nonzero vectors of the span of the frame at a set of `a` chosen places above `p₀`, the link moments of the terms with nonzero discriminant add up to at most `(1 + b⁻⁴) b^(−6ka) 𝒟_main` times the squared unipotent covolume. {lean New.Filling.linkSecondMoment_isOpenElement_le}
- The identity term (4.4.620): `b^(5kf) 𝒟_id ≤ b^(−6ka) 𝒟_main` for any set of `a` chosen places above `p₀`, with `f` the number of infinite places of `E`. {lean New.Filling.pow_mul_identitySecondMoment_le_mul_mainSecondMoment} {lean New.Filling.identitySecondMoment_nonneg}

## Proof
1. Write `T = b^(−6ka) 𝒟_main`; by the identity term, `0 ≤ 𝒟_id ≤ T`. Let `Ω` be the open elements of the fixer: no open element lies in a scalar coset, so `Ω` avoids those cosets and misses `R̄₀`. {lean lines 270-281}
2. The energy estimate feeds the square expansion with `C = (1 + b⁻⁴) T`. With `x = b⁻⁴`, so `0 ≤ x ≤ 1`, `√(1 + x) ≤ 1 + x/2` and `b⁻¹⁵ ≤ x/2`, so the square root of the moment off the Bessel subgroup is at most `(1 + b⁻⁴) √T`. {lean lines 282-296}
3. Over `Ω` all terms have that moment, so `Σ_{s ∈ Ω} ‖P_s‖² ≤ (1 + x)² T ≤ (1 + 4x) T`, as `x ≤ 1`. {lean lines 297-303}

## About this proof
The lemma bounds the second moment over the open elements of a fixer: `Σ ‖P_s‖² ≤ (1 + 4b⁻⁴) b^(−6ka) 𝒟_main`, the main amount cut by the factor `b^(−6k)` for each of the `a` places whose vector is fixed. The proof only assembles. Open elements avoid the scalar cosets of the Bessel subgroup, which is the condition of the square expansion. The energy estimate (4.6.221), where the depth lies, bounds the link moments; the square expansion turns that into the moment, at the cost of a `b⁻¹⁵` share of the identity term, which is smaller still. Its user, the bound on the sum of all second moments (4.4.631), splits each fixer into open and non-open elements and uses this lemma for the open part.

## Not opened
- The proofs of the square expansion (4.4.611) and of the energy estimate (4.6.221).
- The definitions of the amplitude sums, the links, the term discriminant, the unipotent covolume and the main and identity second moments, beyond the words above.
