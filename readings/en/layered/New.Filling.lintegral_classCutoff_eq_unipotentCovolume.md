## What this proof uses
- Standing assumptions: a CM field `E`, with a complex embedding chosen at each infinite place, that contains a primitive `5040`th root of unity; an admissible filling `S` over `E`, whose shape `𝔰` fixes the group `G₁`; and a class `c` of `S`, a double coset `U(X₀)(E⁺) \ U(X₀)(𝔸_f) / K` for the unitary group of the definite space `X₀` of `S` and its free level `K`. {lean New.Filling.lintegral_classCutoff_eq_unipotentCovolume} {lean New.Filling} {lean New.Filling.IsAdmissible} {lean New.Filling.Classes} {lean New.HasPrimitiveRoot5040}
- The real unipotent group: `𝖴_∞` is the product over the infinite places of `E` of the unipotent group of `G₁`, and `μ` is the product of the Haar measures `besselHaar` on its factors. {lean New.Shape.besselHaar} {lean New.Shape.G₁}
- The congruence group: `Γ` is the image in `𝖴_∞` of the group of rational unipotent `γ` with `h_c⁻¹ γ h_c` in the principal congruence subgroup of the level of `S`, where `h_c` is a finite adelic representative of `c`. {lean New.Filling.classUnipotent} {lean New.Filling.classUnipotentToInf}
- The cutoff: `φ_c` is the cutoff `S.classCutoff c`, a function to `[0, ∞]` on tuples of points of `G₁` at the infinite places. {lean New.Filling.classCutoff}
- The covolume (`unipotentCovolume_pos`): `covol` is the explicit number `S.unipotentCovolume`, built from the data of `S` and independent of `c`; it is positive. {lean New.Filling.unipotentCovolume} {lean New.Filling.unipotentCovolume_pos}
- Row coordinates (`measurePreserving_rowCoords`): write a point of `𝖴_∞` as a matrix in the basis of the hyperbolic planes, the middle block and the dual basis; `rowCoords` takes, at every infinite place and for each basis vector `i` of the hyperbolic planes, the free entries of the row of `i` and the imaginary part of its entry in the column of the dual of `i`. It carries `μ` to Lebesgue measure. {lean New.Filling.rowCoords} {lean New.Filling.measurePreserving_rowCoords}
- The box (`exists_box_existsUnique_rowCoords_mem`): there are measurable sets `F_i` of free-entry coordinates and `F′_i` of imaginary-part coordinates, one pair per row, such that for every `u` in `𝖴_∞` exactly one `γ` in `Γ` puts `rowCoords(u γ)` in the box `Q` they span, and the product of all their volumes, taken as real numbers, is `covol`. {lean New.Filling.exists_box_existsUnique_rowCoords_mem}
- Unfolding (`lintegral_classCutoff_eq_measure`): if a measurable set `B` in `𝖴_∞` meets each coset `u Γ` in exactly one point, then for every `y` the integral of `u ↦ φ_c(u y)` against `μ` is `μ(B)`. {lean New.Filling.lintegral_classCutoff_eq_measure}

## Proof
1. Take the box `Q` of the box lemma, spanned by sets `F_i` and `F′_i`; it is measurable, as a product of measurable sets. {lean lines 734-738}
2. Read as a real number, the product of the volumes of the `F_i` and `F′_i` is `covol`. {lean lines 739-740}
3. The preimage `B` of `Q` under `rowCoords` is measurable and meets each coset `u Γ` once, so by unfolding the integral is `μ(B)`. Since `rowCoords` carries `μ` to Lebesgue measure, `μ(B)` is the volume of `Q`, the product of the volumes of the `F_i` and `F′_i`. {lean lines 741-743}
4. That product is finite: if it were infinite its real value would be `0`, but `covol` is positive. So the integral is `covol`. {lean lines 744-745}

## About this proof
The integral of the cutoff over the real unipotent group is the volume of a fundamental domain for the congruence group `Γ`, which is the covolume of `Γ`. The unfolding lemma turns the integral into the measure of any measurable set that meets each coset of `Γ` once. The row coordinates give such a set as a box: in them the Haar measure is Lebesgue measure, and the box lemma's proof notes that `Γ` translates them by explicit lattices, in a triangular way. The volume of the box is the explicit number `covol`, so the answer depends neither on the class `c` nor on the point `y`. The integral takes values in `[0, ∞]`, so the last step checks that the volume of the box is finite.

## Not opened
- The proofs of the box lemma (beyond the comment the About quotes), the unfolding lemma and the measure-preserving property of the row coordinates.
- The definitions of the cutoff, the congruence group, the measure `besselHaar` and the number `covol`, beyond the words above.
