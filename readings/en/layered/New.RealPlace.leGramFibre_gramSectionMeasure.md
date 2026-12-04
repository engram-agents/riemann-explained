## What this proof uses
- Standing assumptions: a shape with group `G₁`, the unitary group of the hermitian form with Gram matrix `J₁`: `ϱ` hyperbolic planes, the standard positive form on an index set `X₀` and one vector `z` of norm `−1`; `k = |X₀|`; `E`, the matrix whose `ϱ + 1` columns are the frame `e₁, …, e_ϱ, z`. {lean New.RealPlace.leGramFibre_gramSectionMeasure} {lean New.Shape.J₁} {lean New.Shape.frameCols}
- Gram coordinates: for hermitian `J`, the Gram map sends a matrix `Y` with `ϱ + 1` columns to the real coordinates `τ` of `Yᴴ J Y`; `T_τ` is the hermitian matrix with coordinates `τ`, and `dτ` is Lebesgue measure in its entries on and above the diagonal. {lean New.gramCoords} {lean New.hermOfReal} {lean New.hermOfReal_gramCoords}
- The point over which we look: `τ₀` are the Gram coordinates of `E` for `J₁`, so `T_{τ₀} = Eᴴ J₁ E`. {lean New.hermOfReal_gramCoords}
- The cell: `Ω` is the set of invertible `(ϱ+1)×(ϱ+1)` matrices `Z` whose inverse has last diagonal entry `ξ` with `|ξ| < 1`. It is open (4.3.89); on it `det Z ≠ 0` (4.3.162) and `ν(Z)² = 1 − |ξ|² > 0` (4.3.90). {lean New.Shape.openCell} {lean New.RealPlace.isOpen_openCell} {lean New.RealPlace.det_ne_zero_of_mem_openCell} {lean New.RealPlace.oneSubNormSqInvCorner} {lean New.RealPlace.oneSubNormSqInvCorner_pos}
- Sections: `𝗀(Z) = |det Z|² − |det Z₀|²`, `Z₀` the upper left `ϱ × ϱ` block; for `Z ∈ Ω`, `γ_Z = gramSection Z` is an element of `G₁` with `Z` as its matrix of products of the frame with its image. {lean New.RealPlace.gramDiscReal} {lean New.RealPlace.gramSection}
- The fixer measure `ds = fixerHaar`: the measure on the fixer of the frame in `G₁` that is Lebesgue measure on its unipotent part times the Haar probability measure on `U(X₀)`. {lean New.RealPlace.fixerHaar}
- The measure on sections (4.3.159): with `σ(j) = 2π^j/(j − 1)!`, `m = gramSectionMeasure` is the image of `σ(k)/2^(ϱ+1) · 𝗀(Z)^(k − 1) dZ ds` over `Z ∈ Ω` and `s` under `(Z, s) ↦ s γ_Z`. {lean New.RealPlace.gramSectionMeasure} {lean New.sphereDensity}
- Sphere masses: `sphereMass(k, r) = σ(k) r^(k − 1)/2` for `r > 0` and `0` for `r ≤ 0`; it is continuous at every `r > 0` (4.3.150). {lean New.RealPlace.sphereMass} {lean New.RealPlace.continuousAt_sphereMass}
- Dual tuples (4.3.140): for hermitian `T′`, `y′(T′) = dualFrameOfGram T′` is a tuple dual to the frame; it has the Gram matrix `T′` when `1 + T′_{last,last} ≥ 0`. {lean New.RealPlace.dualFrameOfGram}
- Moved tuples (4.3.161): for `Z` invertible and `T′ = Z⁻¹ᴴ T_τ Z⁻¹` with `1 + T′_{last,last} ≥ 0`, for every `s ∈ G₁` the tuple `s y′(T′) Z` has Gram coordinates `τ`. {lean New.RealPlace.gramCoords_dualFrameOfGram_mul}
- The corner (4.3.155): for `T′ = Z⁻¹ᴴ (Eᴴ J₁ E) Z⁻¹`, `1 + T′_{last,last} = ν(Z)²`. {lean New.RealPlace.one_add_inv_frameGram_inv_top}
- Coordinates (4.3.153): let `R = freeCols`, whose columns span the vectors orthogonal to the frame. For invertible `Z` the tuples `Y = J₁ E Z + R p` are the `s y′(T′) Z`, `T′ = Z⁻¹ᴴ T_τ Z⁻¹`, and `dp` is `|det Z|^(2(k − 1)) 2^(−ϱ) sphereMass(k, 1 + T′_{last,last}) dτ ds`. {lean New.RealPlace.lintegral_eq_dualFrameOfGram_mul} {lean New.Shape.freeCols}
- The cell is enough (4.3.164): for `K ≥ 0`, the integral of `K(J₁ E Z + R p)` over `Z ∈ Ω` and `p` is at most the integral of `K` over all tuples `Y`. {lean New.RealPlace.setLIntegral_openCell_frame_coords_le}
- The density at the frame (4.3.163): for `Z ∈ Ω`, `|det Z|^(2(k − 1)) 2^(−ϱ) sphereMass(k, ν(Z)²) = σ(k)/2^(ϱ+1) · 𝗀(Z)^(k − 1)`. {lean New.RealPlace.enorm_det_pow_mul_sphereMass}
- Sections in coordinates (4.3.158): for `Z ∈ Ω`, `γ_Z E = y′(T′) Z` with `T′ = Z⁻¹ᴴ (Eᴴ J₁ E) Z⁻¹`. {lean New.RealPlace.dualFrameOfGram_mul_eq_gramSection_mul}
- Fibre measures: `l` is at most the fibre measure `dω / dλ` of `π` over `b` if, for every lower semicontinuous `K ≥ 0`, a bound `∫_{π ∈ S} K dω ≤ C λ(S)` for all open `S` inside some fixed neighbourhood of `b` gives `∫ K dl ≤ C`. {lean New.LeFibreMeasure} {lean New.LeGramFibre}
- Fibre bounds from coordinates: let `ψ_τ(q)`, for `τ` in a neighbourhood `V` of `b`, satisfy `π(ψ_τ(q)) = τ` for almost every `q` with `w_τ(q) ≠ 0`, and let `∫_V dλ(τ) ∫ w_τ K(ψ_τ) dα ≤ ∫ K dω` for measurable `K ≥ 0`. {lean New.LeFibreMeasure.of_coordinates}
- Fibre bounds from coordinates, continued: if `ψ_τ(q)` and `w_τ(q)` are continuous in `τ` at `b` for almost every `q`, the image of `w_b dα` under `ψ_b` is at most the fibre measure `dω / dλ` of `π` over `b`. {lean New.LeFibreMeasure.of_coordinates}
- The conclusion (4.3.165): the image of `m` under `g ↦ g E` is at most the fibre measure `dY / dτ` of the Gram map `Y ↦ Yᴴ J₁ Y` over `τ₀`, `dY` Lebesgue measure. {lean New.RealPlace.leGramFibre_gramSectionMeasure}

## Proof
1. Let `μ = dZ ds` over `Z ∈ Ω` and `s` in the fixer. For Gram coordinates `τ` and `q = (Z, s)`, put `T′_τ(Z) = Z⁻¹ᴴ T_τ Z⁻¹` and the tuple `ψ_τ(q) = s y′(T′_τ(Z)) Z`. {lean lines 523-531}
2. Put the weight `w_τ(q) = |det Z|^(2(k − 1)) 2^(−ϱ) sphereMass(k, 1 + T′_τ(Z)_{last,last})`, and let `τ₀` be the Gram coordinates of `E`. {lean lines 532-537}
3. For almost every `q`, `Z ∈ Ω`; and by the corner, at `τ₀` the radius `1 + T′_{τ₀}(Z)_{last,last}` is `ν(Z)²`. {lean lines 538-542}
4. The tuples lie on their fibres: if `w_τ(q) ≠ 0`, the sphere mass is not `0`, so `1 + T′_τ(Z)_{last,last} > 0`; as `det Z ≠ 0`, moved tuples give `ψ_τ(q)` the Gram coordinates `τ`. {lean lines 543-548}
5. For almost every `q`, `ψ_τ(q)` and `w_τ(q)` are continuous in `τ` at `τ₀`: at `τ₀` the radius is `ν(Z)² > 0`, where the sphere mass is continuous. {lean lines 549-554}
6. For measurable `K ≥ 0`, `∫ dτ ∫ w_τ K(ψ_τ) dμ ≤ ∫ K dY`: exchanging the integrals, the coordinates turn the integral over `τ` and `s` at each `Z ∈ Ω` into `∫ K(J₁ E Z + R p) dp`, and the cell is enough. {lean lines 555-565}
7. At `τ₀`, for almost every `q`, the weight is `σ(k)/2^(ϱ+1) · 𝗀(Z)^(k − 1)` by the density at the frame, and `ψ_{τ₀}(q) = s γ_Z E` by sections in coordinates. So the image of `m` under `g ↦ g E` is the image of `w_{τ₀} dμ` under `ψ_{τ₀}`. {lean lines 566-576}
8. Fibre bounds from coordinates, with `V` all `τ` and steps 4, 5 and 6, bound that image by the fibre measure of the Gram map over `τ₀`. {lean lines 577-579}

## About this proof
The theorem says that the law of the frame moved by `s γ_Z` is no larger than the natural measure on the tuples with the frame's Gram matrix. The proof embeds that fibre in a family: the coordinates write all tuples `J₁ E Z + R p` as `s y′(T′) Z`, with Lebesgue measure `w_τ dτ dμ`, and each `τ` picks the tuples with Gram coordinates `τ`. At `τ = τ₀` the tuple is `s γ_Z E` and the weight is the density of `m`, so `m` moved to the frame is the slice `w_{τ₀} dμ`. A slice of a measure that integrates over `τ` to at most `dY`, and varies continuously at `τ₀`, is at most the fibre measure there. Its user, 4.3.166, combines this with the lemma on frames to get the mean value inequality.

## Not opened
- The proofs of 4.3.89, 4.3.90, 4.3.150, 4.3.153, 4.3.155, 4.3.158, 4.3.161, 4.3.162, 4.3.163 and 4.3.164, of `hermOfReal_gramCoords` and of the fibre bounds from coordinates.
- The definitions of the shape, the frame, `freeCols`, `γ_Z`, the fixer measure and the tuple `y′`, beyond the words above.
