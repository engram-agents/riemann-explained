## What this proof uses
- Standing assumptions: admissible filling data `S` for a unitary group over a CM field `E` with a CM type and Weil data; `Ḡ` the product of the general linear groups over the residue fields at the chosen places above `p₀`, `p₁`; a map `u` from `Ḡ` to a complex inner product space; `k` the rank of `X₀`.
- The hypotheses: the second moment of the amplitude sums of the uncut Bessel function over all rational terms has positive type, its value at `{a⁻¹ b}` being `⟨u(a), u(b)⟩`, and at `{1}` it is at most `2 D_X`, with `D_X` the dimension of the source.
- Filling data: among its fields, the size parameter `b` is at least `1000`. {lean New.Filling}
- The second moment: for blocks `A(c, s, c')` and a set `Ω` in `Ḡ`, `ν⁻²` times the sum of `‖A(c, s, c')‖²` over classes `c`, `c'` and `s ∈ Ω`. {lean New.Filling.secondMoment}
- Second moments add (4.4.617): the second moment over `Ω` is the sum of the second moments at the elements of `Ω`. {lean New.Filling.secondMoment_eq_sum_secondMoment_singleton}
- Second moments, and the main second moment `𝒟_main`, are nonnegative. {lean New.Filling.secondMoment_nonneg} {lean New.Filling.mainSecondMoment_nonneg}
- Frame vectors: at a chosen place `w` above `p₀`, a nonzero vector in the span of the frame `e₁, …, e_ϱ, z`, taken modulo `w` or modulo its conjugate. {lean New.Filling.FrameVector}
- Fixers: for a set of chosen places and a frame vector at each, the subgroup of `Ḡ` of elements that fix the vector at every place of the set. {lean New.Filling.fixer} {lean New.Filling.mem_fixer}
- Adding a place (4.4.407): for `w` not in the set, the fixer of the set with `w` added, and the vector at `w` set to `d`, is the old fixer intersected with the subgroup fixing `d` at `w`. {lean New.Filling.mem_fixer_insert}
- Sums over a subgroup (4.4.584): a sum over the elements of a subgroup with a property, read as a sum over the whole group. {lean New.sum_subgroup_filter}
- Positive type is largest at `1` (4.4.583): a real function `β` on a group with `β(a⁻¹ b) = ⟨u(a), u(b)⟩` has `β(s) ≤ β(1)` for every `s`. {lean New.le_apply_one_of_inner_eq}
- Every place (4.4.625): for admissible `S` over a field with a primitive `5040`-th root of unity, if every second moment at `{s}` is at most `2 D_X`, then over the fixer of frame vectors at all `f` chosen places above `p₀` it is at most `b^{−6kf} 𝒟_main`. {lean New.Filling.secondMoment_fixer_univ_le}
- Open elements: `s` is open if at some chosen place above `p₀` no leading minor of size below `ϱ + 1` of the matrix of products of the frame with its image under `s` vanishes. {lean New.Filling.IsOpenElement}
- Open elements of a fixer (4.4.626): for admissible `S` with Weil data and frame vectors at `a` chosen places above `p₀`, the second moment over the open elements of their fixer is at most `(1 + 4 b⁻⁴) b^{−6ka} 𝒟_main`. {lean New.Filling.secondMoment_fixer_isOpenElement_le}
- Elements that are not open (4.4.629): for admissible `S`, `β ≥ 0` of positive type, a subgroup `Γ` and a chosen place `w` above `p₀`: if for each frame vector at `w` the elements of `Γ` fixing it carry at most `b^{−6k}` of `Σ_Γ β`, the non-open ones carry at most `b⁻⁴` of it. {lean New.Filling.sum_not_isOpenElement_le}
- Closing the inequality (4.4.630): if `M ≤ (1 + 4x) C + x M` with `0 ≤ x ≤ 1/10` and `C ≥ 0`, then `M ≤ (1 + 9x) C`. {lean New.Filling.le_one_add_nine_mul_of_le_add}

## Proof
1. Write `β(s)` for the second moment at `{s}`, and the mass of a set of chosen places above `p₀` with a frame vector at each for the sum of `β` over their fixer. Choose the places and vectors that make `b^{6k · #places}` times the mass largest. {lean lines 449-466}
2. It suffices that this mass is at most `(1 + 9 b⁻⁴) b^{−6k · #places} 𝒟_main`: the full sum is the mass with no places, which by the choice is at most `b^{6k · #places}` times this mass. {lean lines 467-476}
3. If the places are all the chosen places, the mass is the second moment over their fixer. Each `β(s) ≤ β(1) ≤ 2 D_X`, since positive type is largest at `1`, so the bound for every place gives it. {lean lines 477-483}
4. Otherwise take a chosen place `w` not among them. For a frame vector `d` at `w`, the elements of the fixer that also fix `d` form the fixer with `w` added, so by the choice they carry at most `b^{−6k}` of the mass. {lean lines 484-497}
5. Hence the non-open elements of the fixer carry at most `b⁻⁴` of the mass, and the open ones at most `(1 + 4 b⁻⁴) b^{−6k · #places} 𝒟_main`. {lean lines 498-506}
6. Adding the two parts gives `M ≤ (1 + 4x) C + x M` for the mass `M`, with `x = b⁻⁴ ≤ 1/10` as `b ≥ 1000` and `C = b^{−6k · #places} 𝒟_main`, and the closing inequality gives the claim. {lean lines 507-513}

## About this proof
This bounds the sum over the finite group `Ḡ` of a second moment of positive type by `(1 + 9 b⁻⁴) 𝒟_main`, given a bound on its value at the identity. The argument is a maximal choice over fixers of frame vectors, weighted by `b^{6k}` per place. Its weight cancels the factor `b^{−6k}` per place in the bounds below, so the full sum is controlled by the mass of the best fixer. If that fixer uses every chosen place, the bound for every place applies. Otherwise, at a free place, maximality says each vector's stabiliser carries little of the mass, so few elements are not open, and the open elements are bounded directly. The depth is in the two bounds on fixers (4.4.625, 4.4.626) and in the count of elements that are not open (4.4.629). The user (4.4.654) supplies positive type and the bound at the identity.

## Not opened
- The proofs of the bounds over fixers (4.4.625, 4.4.626) and of the count of elements that are not open (4.4.629), where the amplitudes and the leading minors enter.
- The proofs of 4.4.583, 4.4.584, 4.4.407, 4.4.617 and 4.4.630.
- The definitions of the frame, the amplitude sum and the size parameter beyond the words above.
