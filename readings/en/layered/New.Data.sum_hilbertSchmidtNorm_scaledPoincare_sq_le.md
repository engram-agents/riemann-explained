## What this proof uses
- Standing assumptions: admissible data `D`, with the scale `b`, the finite group `𝖦` of the data and its filling data `S`; `L` the scaled Poincaré map, `L*` its adjoint, and `‖·‖` the Hilbert–Schmidt norm.
- The group: `𝖦 = ∏ GL_r(𝔽_w)`, over the chosen places `w` above the two level primes. {lean New.Data.chosenGL}
- The filling's group `Ḡ`: the same product, with the chosen places sorted by the level prime below them. {lean New.Filling.ResidueGL}
- The level representation: the action of `Ḡ` on the forms on `Y₀` of principal level, the chosen places sorted by the level prime below them. {lean New.Data.levelRepresentation}
- At `s`, it is the principal representation of `𝖦` at the uncurried form of `s`. {lean New.Data.levelRepresentation_apply}
- It is unitary. {lean New.Data.inner_levelRepresentation}
- Unfolding: for `s` in `Ḡ`, classes `c`, `c'` and Bessel coordinates `i`, `j`, `⟨s L e_{c',j}, L e_{c,i}⟩ = ν⁻¹ Σ_γ A_γ(i, j)`, over the rational `γ` with `h_c⁻¹ γ h_{c'}` integral with reduction `s`. So `L` has amplitude blocks for the level representation. {lean New.Data.hasAmplitudeBlocks_scaledPoincare}
- Its terms: `A_γ` integrates `W(y) ⊗ W(γ⁻¹ y)^*` against cutoffs, with `W` the Bessel function, and `ν` is the covolume of the rational unipotent points. {lean New.Data.hasAmplitudeBlocks_scaledPoincare}
- The second moment for filling data: for admissible filling data over a CM field with Weil data, a unitary representation `ρ` of `Ḡ` and a map `P` from the source with amplitude blocks, `Σ_{s ∈ Ḡ} ‖P* ρ(s) P‖² ≤ (1 + 9 b⁻⁴) D_X² / (deg · mass)`, with `D_X` the dimension of the source. {lean New.Filling.HasAmplitudeBlocks.sum_hilbertSchmidtNorm_sq_le}
- The main second moment: `D_X² / (deg · mass)`, with `deg` the product of the degrees of the local Bessel systems and `mass` the mass of the genus of the standard lattice. {lean New.Filling.mainSecondMoment}

## Proof
1. The scaled Poincaré map has amplitude blocks for the level representation, which is unitary, so the second moment for filling data gives the bound, summed over the filling's group `Ḡ`. {lean lines 275-277}
2. That sum is the sum over `𝖦`: uncurrying the index is a bijection from `Ḡ` to `𝖦`, and at each `s` the level representation is the principal representation at the uncurried form. {lean lines 278-281}

## About this proof
This is the second moment of the scaled Poincaré map: the sum over the finite group `𝖦` of `‖L* s L‖²` is at most `(1 + 9 b⁻⁴)` times `D_X² / (deg · mass)`. The work is elsewhere. The second moment for filling data (4.4.654) proves the bound for any unitary representation and any map whose blocks `L* s L` are sums of amplitudes over rational elements with a given reduction. The unfolding (4.1.52) says the scaled Poincaré map has such blocks. This proof joins the two: the representation is unitary, and summing over the filling's group, which sorts the chosen places by the level prime below them, is the same as summing over `𝖦`. Its user (4.1.60) multiplies the bound by the dimension of the target and bounds that dimension by `#𝖦 · deg · mass`, which cancels the denominator `deg · mass`.

## Not opened
- The proofs of the unfolding (4.1.52) and of the second moment for filling data (4.4.654), where the bound `1 + 9 b⁻⁴` is proved.
- The definitions of the Poincaré map and its scale, the amplitudes, the cutoffs and the Bessel systems, beyond the words above.
