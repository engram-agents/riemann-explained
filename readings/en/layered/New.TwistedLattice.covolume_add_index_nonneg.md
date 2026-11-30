## What this proof uses
- Standing assumptions: a twisted lattice `L` with injective lifts; vectors `y` (`n` of them) and `z` (`n'`) forming a basis of `V`; an allowed twist `θ(ι)` for each prime and isomorphism `ι`; covolume and index bounds `c`, `δ` for `y`; scalars `γ(ξ) ≠ 0` making the lifts of `z` integral; shortness and height bounds `b_short`, `b_denom`, `b_volume`.
- Gram determinant of a composite: for a linear map `u` and `dim W` vectors `x` of `W`, `Gram(u ∘ x) = (normDet u)² · Gram(x)`. {lean New.det_gram_comp}
- Index gives a height: if `y` has index at most `δ` and each `γ_ι Θ_{ξ_ι} z_i` is integral at `ι` and at its conjugate `ῑ`, the family `|γ_ι|^{2n'} Gram(ξ_ι)` has height at most `2δ`. {lean New.TwistedLattice.heightLe_pow_mul_det_gram}
- Adjoining vectors (Fischer and Hadamard): if `y` has covolume at most `c` and `⟨σ Θ₁ z_i, σ Θ₁ z_i⟩ ≤ e^h` for all `i` and `σ`, then `y` with the `z_i` has covolume at most `c + n' h`. {lean New.TwistedLattice.CovolumeLe.sumElim}
- Conjugates of a Gram determinant: covolume at most `c` gives `|σ Gram(1)| ≤ e^c` for every automorphism `σ` of `ℂ`. {lean New.TwistedLattice.CovolumeLe.norm_map_det_gram_le}
- Heights multiply: the heights of two families add in their product, and a power multiplies the height. {lean New.HeightLe.mul} {lean New.HeightLe.pow}
- The volume is nonzero: if the lift `Θ_ξ` is injective, `Z(ξ) ≠ 0`, so one may divide by it. {lean New.TwistedLattice.volume_ne_zero}
- The product formula: a nonzero `z` whose constant family has height at most `h`, with `|σ z| ≤ e^{c'}` for every `σ`, has `−h ≤ c'`. {lean New.HeightLe.neg_le_of_norm_map_le}

## Proof
1. Write `Gram(ξ)` for the Gram determinant of `Θ_ξ y_1, …, Θ_ξ y_n, Θ_ξ z_1, …, Θ_ξ z_n'`. As these come from a basis of `V`, `Gram(ξ) = Z(ξ) · Gram_V`, with `Gram_V` the Gram determinant of the basis in `V`. {lean lines 491-493}
2. Hence for each `ι`, with `γ = γ(ξ_ι)`: `Gram(1) = |γ|^{2n'} Gram(ξ_ι) · |γ|^{−2n'} · Z(1)/Z(ξ_ι)`. {lean lines 494-498} {ai}
   `Gram_V` cancels between the two twists, so the untwisted number may be read at the prime of `ι` through the twist `ξ_ι`. The twist may change from one prime to the next; the number does not. Each prime sees the lattice through the twist that makes it integral there, and the price is only the volume ratio `Z(1)/Z(ξ_ι)` and the denominators `γ`.
3. The first factor has height at most `2δ`: at `ι` and at `ῑ` the index matrices make the `Θ_{ξ_ι} y_k` integral, and `γ` makes the `Θ_{ξ_ι} z_i` integral. {lean lines 499-501}
4. Multiplying heights, the constant family `Gram(1)` has height at most `2δ + n' b_denom + b_volume`. {lean lines 502-503}
5. `Gram(1) ≠ 0`, since `Θ₁` is injective and `y` with `z` is linearly independent. {lean lines 504-505}
6. At every automorphism `σ` of `ℂ`, `|σ Gram(1)| ≤ exp(c + n' b_short)`, by adjoining the `z_i` to `y`. {lean lines 506-507}
7. By the product formula, `−(2δ + n' b_denom + b_volume) ≤ c + n' b_short`, which is the claim. {lean lines 508-508}

## About this proof
This is what the reader calls a Liouville inequality (a lower bound for the covolume of a family in terms of its index and heights), for one number, `Gram(1)`, the Gram determinant of a basis under the untwisted lift. It is nonzero, small at every archimedean place when the covolume and the completing vectors are small, and divisible at every prime as far as the index allows; the product formula forbids all three at once beyond a point, which is the statement. Size-versus-divisibility bounds for determinants are classical (the file cites Bost, and Laurent's interpolation determinants). The new ingredient is the twist. Divisibility at `ℓ` is not read on the untwisted lattice but through `Θ_{ξ_ι}`, a lift twisted by a character chosen for that prime: sizes are read untwisted, valuations twisted, and each exchange costs the height of `Z(1)/Z(ξ_ι)` and the denominators of the completing vectors. The index is paid twice, `2δ`, because a Gram determinant pairs a vector with the conjugate of another, so integrality is needed at `ι` and at `ῑ`. Theorem C (integral forms are long) applies this theorem with twists from a regular family, chosen so that these two costs stay small; that is how the main amount appears on the lower side of the main inequality.

## Not opened
- The local integrality of a twisted Gram determinant at `ι` and `ῑ`, behind the index step.
- Fischer's and Hadamard's inequalities behind adjoining vectors.
- The product formula over `ℚ`, and its use for families of complex numbers.
- How Theorem C chooses the twists and bounds `b_denom` and `b_volume`.
