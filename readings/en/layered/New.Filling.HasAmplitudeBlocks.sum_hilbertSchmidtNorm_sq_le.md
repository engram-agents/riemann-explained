## What this proof uses
- Standing assumptions: admissible filling data `S` for a unitary group over a CM field `E` with a CM type and Weil data; `Ḡ` the product of the general linear groups over the residue fields at the chosen places above `p₀`, `p₁`; a representation `ρ` of `Ḡ` on a finite-dimensional complex inner product space `V`; a linear map `P` from the source to `V`.
- The hypotheses: `ρ` is unitary, and `P` has amplitude blocks (next line).
- Amplitude blocks: the block `(c, c')` of `P_s = P* ρ(s) P` is the conjugate of `A(c, s, c')/ν`, with `ν > 0` the unipotent covolume and `A(c, s, c')` the sum, over rational `γ` with `h_c⁻¹ γ h_{c'}` integral of reduction `s`, of an integral of `W(y) ⊗ W(γ⁻¹y)*` against cutoffs. {lean New.Filling.HasAmplitudeBlocks}
- The second moment: for blocks `A(c, s, c')` and a set `Ω` in `Ḡ`, `ν⁻²` times the sum of `‖A(c, s, c')‖²` over classes `c`, `c'` and `s ∈ Ω`. {lean New.Filling.secondMoment}
- Norms are second moments (4.4.635): with amplitude blocks, the squared Hilbert–Schmidt norm of `P_s` is the second moment at `{s}` of the amplitude sums of the uncut Bessel function over all rational terms. {lean New.Filling.HasAmplitudeBlocks.hilbertSchmidtNorm_sq_eq_secondMoment}
- Translates have positive type (4.1.33): for a unitary `ρ` and a map `B`, the Hilbert–Schmidt vectors of `(ρ(s)B)(ρ(s)B)*` and `(ρ(t)B)(ρ(t)B)*` have inner product `‖B* ρ(s⁻¹t) B‖²`. {lean New.inner_hilbertSchmidtVector_translate}
- At the identity (4.4.653): with amplitude blocks, over a field with a primitive `5040`-th root of unity, `‖P* P‖² ≤ 2 D_X` in Hilbert–Schmidt norm, with `D_X` the dimension of the source. {lean New.Filling.HasAmplitudeBlocks.hilbertSchmidtNorm_adjoint_comp_sq_le}
- The bound from positive type (4.4.631): for admissible `S` with Weil data, if the second moment at `{a⁻¹ b}` is `⟨u(a), u(b)⟩` for vectors `u` of a complex inner product space, and at `{1}` it is at most `2 D_X`, then its sum over `Ḡ` is at most `(1 + 9 b⁻⁴) 𝒟_main`. {lean New.Filling.sum_secondMoment_le}
- The main second moment: `𝒟_main = D_X² / (deg · mass)`, with `deg` the product of the degrees of the local Bessel systems and `mass` the mass of the genus of the standard lattice. {lean New.Filling.mainSecondMoment}

## Proof
1. For `s` in `Ḡ`, let `u(s)` be the Hilbert–Schmidt vector of `(ρ(s)P)(ρ(s)P)*`. As `ρ` is unitary, `⟨u(s), u(t)⟩ = ‖P_{s⁻¹t}‖²`, which is the second moment at `{s⁻¹t}`: the second moment has positive type. {lean lines 572-575}
2. At the identity the second moment is `‖P* P‖²`, which is at most `2 D_X`. {lean lines 576-579}
3. The bound from positive type bounds the sum over `Ḡ` of the second moments, and each of them is `‖P_s‖²`. {lean lines 580-580}

## About this proof
This is the second moment for filling data: for a unitary representation `ρ` of `Ḡ` and a map `P` whose blocks `P* ρ(s) P` are sums of amplitudes over the rational elements with reduction `s`, the squared Hilbert–Schmidt norms `‖P* ρ(s) P‖²`, summed over the finite group `Ḡ`, are at most `(1 + 9 b⁻⁴)` times `D_X² / (deg · mass)`, with `b` the size parameter of `S`. The depth is in the bound from positive type (4.4.631); this proof supplies its two inputs. Unitarity enters through positive type: the inner product of two translates depends only on `s⁻¹t`. The value at the identity comes from 4.4.653. Its user (4.1.59) applies it to the scaled Poincaré map and the level representation.

## Not opened
- The proof of the bound from positive type (4.4.631), where the main term and the factor `1 + 9 b⁻⁴` come from.
- The proofs of 4.4.635, 4.4.653 and 4.1.33.
- The definitions of the amplitude sum, the cutoffs, the Bessel systems and their degrees, and the mass.
