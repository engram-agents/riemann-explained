## What this proof uses
- Standing assumptions: a shape `𝔰` with `n = ϱ + 1` frame vectors and `G₁` of rank `r`; a Bessel system `X` with size parameter `b` and decay parameter `f`, with `W` its Bessel function; an element `γ` of `G₁` and a radius `ρ`. {lean New.BesselSystem}
- The hypotheses (4.3.63, 4.3.3): the frame Gram matrix `Z` of `γ` has positive Gram discriminant `𝗀(Z)`; some `y` has `y` and `γ⁻¹ y` in the box of radius `ρ`; and `b ≤ ρ`. {lean New.RealPlace.gramDiscReal} {lean New.frameBox}
- The conclusion (4.3.234, 4.3.225): there are a compact set `C`, a finite measure `ν`, a probability measure `P` on the fixer factors and a measurable map `g` from them into the fixer of the frame that form an open cell bound at `γ` and `ρ`, as on the next line. {lean New.BesselSystem.exists_isOpenCellBound} {lean New.Shape.FixerFactors}
- An open cell bound (4.3.231): `ν` has mass at most the squared pairing bound of `X` at `(γ, ρ)`; for bounded measurable `φ`, the mean over `P` of the squared Hilbert–Schmidt norm of `∫_C φ(z) W(γ g(p) z) ⊗ W(g(p) z)^*` is at most `∫ |φ|² dν`; and for almost every `p`, `C` contains every `z` in the box with Bessel length of `γ g(p) z` at most `ρ`. {lean New.BesselSystem.IsOpenCellBound}
- The size parameter: a Bessel system has `b ≥ 8 r`. {lean New.BesselSystem}
- Entries of the Gram matrix (4.3.21): the entry `(i, j)` of `Z` has norm at most `‖y⁻¹ f_i‖ ‖y⁻¹ γ f_j‖`, the lengths of the frame vectors moved by `y⁻¹` and by `y⁻¹ γ`. {lean New.norm_realFrameGram_le_mul}
- A larger radius (4.3.222): if `𝗀(Z) > 0`, `n ≤ ρ`, `1 ≤ ρ` and the entries of `Z` have norm at most `ρ²`, then `ρ ≤ ρ^(9n) / 𝗀(Z)`. {lean New.le_pow_div_gramDiscReal}
- Its inverse (4.3.221): if `𝗀(Z) > 0` and `1 ≤ ρ`, then `(ρ^q / 𝗀(Z))⁻¹ ≤ 𝗀(Z)` for every natural `q`. {lean New.inv_pow_div_gramDiscReal_le}
- The open cell (4.3.87, 4.3.76): `Z` lies in the open cell exactly when `𝗀(Z) > 0`. {lean New.RealPlace.mem_openCell_iff} {lean New.Shape.openCell}
- Through the section (4.3.230, 4.3.118): for `γ` whose frame Gram matrix `Z` lies in the open cell, and `γ_Z` the section of `Z`, some `s` in the Bessel subgroup and a measurable map `g` from the pairs `(h, v)` of the fixer factors into the fixer of the frame have `γ g(h, v) = s γ_Z (v h)⁻¹`. {lean New.exists_mul_eq_mul_gramSection_mul} {lean New.RealPlace.gramSection}
- The kernel bound at the section (4.3.233, 4.3.232): for `b ≤ ρ′`, `ρ′⁻¹ ≤ 𝗀(Z)`, entries of `Z` of norm at most `ρ′²`, `s` and all `g(p)` in the Bessel subgroup, some `C`, `ν`, `P` give the bound of the next line. {lean New.BesselSystem.exists_isKernelBound_gramSection} {lean New.BesselSystem.IsKernelBound}
- Its bound: the mean over `P` of the squared norm of `∫_C φ(z) W(s γ_Z (v h)⁻¹ z) ⊗ W(g(h, v) z)^*` is at most `∫ |φ|² dν`; `ν` has mass at most `ρ′^(10⁵ n⁴) |I|² / (deg · c · (𝗀(Z)/2)^(k−1))`; and `C` captures, for almost every `p`, the `z` of the box of radius `ρ′` with Bessel length of `s γ_Z (v h)⁻¹ z` at most `ρ′`. {lean New.BesselSystem.exists_isKernelBound_gramSection}
- The squared pairing bound (4.3.64): with `ρ′ = ρ^(9n) / 𝗀(Z)`, that mass bound is the squared pairing bound of `X` at `(γ, ρ)`; there `|I|` is the dimension of the values of `W`, `deg` the degree of `X`, `c` the open cell constant and `k` the rank of the positive space `X₀` of the shape. {lean New.pairingBoundSq}

## Proof
1. `n ≤ r ≤ 8 r ≤ b ≤ ρ`, so `n ≤ ρ` and `1 ≤ ρ`. {lean lines 702-704}
2. The entries of `Z` have norm at most `ρ²`, as `y` and `γ⁻¹ y` lie in the box of radius `ρ`. {lean lines 705-707}
3. Let `ρ′ = ρ^(9n) / 𝗀(Z)`; then `ρ ≤ ρ′`, so the entries of `Z` have norm at most `ρ′²`. {lean lines 708-710}
4. `Z` is in the open cell, so the section gives `s` and the map `g` into the fixer with `γ g(h, v) = s γ_Z (v h)⁻¹`. {lean lines 711-714}
5. The kernel bound at the section, with `b ≤ ρ ≤ ρ′`, `ρ′⁻¹ ≤ 𝗀(Z)` and the fixer inside the Bessel subgroup, gives `C`, `ν` and `P`, with mass at most the squared pairing bound. {lean lines 715-718}
6. They form the open cell bound: `g` is measurable into the fixer, and a point `z` of the box of radius `ρ` with Bessel length of `γ g(p) z` at most `ρ` meets the same conditions with `ρ′`, hence lies in `C`. {lean lines 719-723}

## About this proof
This is the open cell bound at one place: averaged over random shifts by the fixer of the frame, the kernel `W(γ g z) ⊗ W(g z)^*` on a compact set is an `L²` contraction into a measure of mass at most the squared pairing bound. The work is in the kernel bound at the section of the Gram matrix (4.3.233). This proof only moves `γ` to that section: it writes `γ` times a shift as an element of the Bessel subgroup times the section, and chooses the radius `ρ′ = ρ^(9n) / 𝗀(Z)`, large enough for the Gram matrix and the boxes and whose power is the squared pairing bound. Its user is the full-kernel bound at all places (4.3.240).

## Not opened
- The proofs of the kernel bound at the section (4.3.233) and of the passage through the section (4.3.230).
- The definitions of the frame, the section, the fixer and its factors, the open cell constant `c` and the pairing bounds, beyond the words above.
