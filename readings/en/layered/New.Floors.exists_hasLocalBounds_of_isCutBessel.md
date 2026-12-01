## What this proof uses
- Standing assumptions: a shape `𝔰` with `ϱ` hyperbolic planes, `n = ϱ + 1`, the unitary group `U(k)` of `k × k` matrices and `G₁` of rank `r`; a nonempty finite set `I` with a unitary representation `rep` of `U(k)` on `ℂ^I`; reals `ρ`, `b` and whole numbers `s`, `f`; continuous functions `F`, `W` on `G₁` with values in `ℂ^I`. {lean New.Floors.IsCutBessel}
- The hypotheses: `F` is the cut of `W` for `rep`, `ρ`, `s`, `b`, `f` (4.7.378); `deg > 0`; the matrix coefficient `g ↦ ⟨W, R(g) W⟩`, the pairing taken in `L²(𝖴∖G₁)` (4.7.416), `R` right translation and `𝖴` the unipotent group, has squared `L²` norm over `G₁` at most `|I|² / deg`; `deg · Θ ≤ b^(4r²)`, with `Θ` the scaled volume ratio (4.3.58); and `f ≥ 4000 n`. {lean New.Floors.quotientPairing} {lean New.Shape.scaledVolumeRatio}
- The ball hypothesis: for every real `T ≥ 1`, `deg` times the volume of the `g` in `G₁` with `‖g‖ ≤ T` is at most `T^(9r²) b^(99r²)`. {lean New.Floors.exists_hasLocalBounds_of_isCutBessel}
- The conclusion (4.7.434): there are forms `J_i(p, q)`, `i ≥ 0`, on pairs of sequences of nonzero complex numbers, with local bounds for `b`, `F` and `deg` (4.3.69). {lean New.HasLocalBounds}
- Cut Bessel functions (4.7.378): `F` and `W` form a cut pair with base `b` and decay rate `f`, the numbers `ρ`, `s`, `b` satisfy the size hypotheses of a real place, and `rep` is irreducible: a matrix commuting with every `rep u` is scalar. {lean New.Floors.IsCutBessel}
- Local bounds (4.3.69), part (a): `J` is a sieve system (4.6.4) with character `wave(c) = exp(c − c̄)`, entries `c ↦ c` for `c ≠ 0` (and `1` at `0`), `ι(z) = z⁻¹`, top index `ϱ`, bottom bound `(1 + b⁻¹⁰) / deg`, weights `Λ_i` (next line) and decay `Δ` (the line after). {lean New.HasLocalBounds} {lean New.SieveSystem}
- The weights (4.6.2): `Λ_i(p)` is `0` unless each partial product `δ_l = p_0 ⋯ p_l`, `l < i`, has `|δ_l| ≤ b^(60n²)`, and then it is `∏_(l < i) max(1, |δ_l|⁻¹)^(n⁶)`. {lean New.headWeight}
- The decay (4.6.1): `Δ(ξ) = Θ b^(2000n⁹) ℓ_(k − n⁷)(|ξ|⁻¹)`, with `ℓ_j(u) = u^j min(1, u)⁶` and `k − n⁷` truncated at `0`. {lean New.dampedPower}
- Local bounds, part (b): for `σ` in the floor group of `ϱ` and `p`, `q` with `h(z, σz) = p_ϱ = q_ϱ`, `J_n(p, q)` is the inner product of the normalised orbital integrals (4.3.68) of `σ` and `F` at `p` and at `q`. {lean New.HasLocalBounds} {lean New.normalizedOrbitalIntegral}
- A sieve system (4.6.4), first clauses: `wave(0) = 1`; for `i ≤ ϱ`, give `p` and `q` the entry `c` at position `i`; then `wave(ξc) J_(i+1)` is integrable in `c`, its integral is `J_i(p, q)` if `ξ = 0` and has modulus at most `Δ(ξ) Λ_i(p) Λ_i(q)` if `ξ ≠ 0`. {lean New.SieveSystem}
- Its last clauses: `J_(ϱ+1)` is continuous, and positive semidefinite on sequences with a common entry at position `ϱ`; `|J_0| ≤ (1 + b⁻¹⁰) / deg`; and for `i < ϱ`, if `ξ = p_i⁻¹ − q_i⁻¹ ≠ 0`, then `|J_(i+1)(p, q)| ≤ Δ(ξ) Λ_(i+1)(p) Λ_(i+1)(q)`. {lean New.SieveSystem}
- The floor forms (4.7.384, 4.7.238): `C` is the normalising constant `vol U(k) / vol U(r) / (λ |I|)²`, `λ` the ratio of two Haar measures; `𝓘_i(p, q; ω)` is the form of floor `i` of `F` with weight `ω`. {lean New.Floors.IsCutBessel.formConst} {lean New.Floors.PlaceData.floorForm}
- The cell vector (4.7.409): `Ξ(p)` is the normalised orbital integral of `F` at `p` for the chart of floor `ϱ` at `p_ϱ`. {lean New.Floors.normalizedCellIntegral}
- Descent below the top (4.7.433): for `i < ϱ`, with the entry `c` at position `i`, `wave(ξc) C 𝓘_(i+1)(p, q; 1)` is integrable in `c`, with integral `C 𝓘_i(p, q; ω)`, where `ω(g) = wave(ξ h_ii(g))` and `h_ii(g)` is the diagonal frame entry `i` of `g`. {lean New.Floors.IsCutBessel.integrable_and_integral_wave_mul_floorForm_succ}
- Descent at the top (4.7.415): with the entry `c` at position `ϱ`, `wave(ξc) ⟨Ξ(p), Ξ(q)⟩` is integrable in `c`, with integral `C 𝓘_ϱ(p, q; ω)`, where `ω(g) = wave(ξ h(z, gz))`. {lean New.Floors.IsCutBessel.integrable_and_integral_wave_mul_inner_normalizedCellIntegral}
- The twisted bound (4.7.431): for `i ≤ ϱ` and `ν ≠ 0`, `|I| · |C 𝓘_i(p, q; g ↦ wave(ν h_ii(g)))| ≤ Δ(ν) Λ_i(p) Λ_i(q)`. {lean New.Floors.IsCutBessel.norm_floorForm_wave_le}
- The mass (4.7.430): under the hypotheses on `deg` above, `|C 𝓘_0(p, q; 1)| ≤ (1 + b⁻¹⁰) / deg` for all `p`, `q`. {lean New.Floors.IsCutBessel.norm_floorForm_zero_le}
- Unequal entries (4.7.432): for `i + 1 ≤ ϱ` and `ν = p_i⁻¹ − q_i⁻¹ ≠ 0`, `|I| · |C 𝓘_(i+1)(p, q; 1)| ≤ Δ(ν) Λ_(i+1)(p) Λ_(i+1)(q)`. {lean New.Floors.IsCutBessel.norm_floorForm_heads_le}
- Continuity (4.7.410): `Ξ(p)` is continuous in `p`. {lean New.Floors.IsCutBessel.continuous_normalizedCellIntegral}
- The top inner product (4.7.412): for `σ` in the floor group of `ϱ` with `h(z, σz) = p_ϱ` and `q_ϱ = p_ϱ`, `⟨Ξ(p), Ξ(q)⟩` is the inner product of the normalised orbital integrals of `σ` and `F` at `p` and at `q`. {lean New.Floors.IsCutBessel.inner_normalizedCellIntegral_eq_of_last_entry}

## Proof
1. Take `J_i(p, q) = C 𝓘_i(p, q; 1)` for `i ≤ ϱ`, and `J_i(p, q) = ⟨Ξ(p), Ξ(q)⟩` for `i > ϱ`, in particular for `i = ϱ + 1 = n`. {lean lines 707-714}
2. As `I` is nonempty, `|I| ≥ 1`. {lean lines 716-716}
3. `wave(0) = exp(0) = 1`. {lean lines 718-718}
4. Part (b) is the top inner product (4.7.412). {lean lines 724-725}
5. For `i ≤ ϱ`, descent below the top (4.7.433) if `i < ϱ`, or at the top (4.7.415) if `i = ϱ`, where `h(z, gz)` is the diagonal frame entry `ϱ` of `g`, makes `wave(ξc) J_(i+1)` integrable with integral `C 𝓘_i(p, q; ω)`. {lean lines 726-735}
6. At `ξ = 0`, `ω = 1` and the integral is `J_i(p, q)`; at `ξ ≠ 0`, its modulus is at most `|I|` times the modulus of `C 𝓘_i(p, q; ω)`, and the twisted bound (4.7.431) applies. {lean lines 736-741}
7. The top form `⟨Ξ(p), Ξ(q)⟩` is a Gram form (inner products of vectors), so it is positive semidefinite on any finite family of sequences. {lean lines 742-744}
8. It is continuous, as `Ξ` is (4.7.410). {lean lines 745-746}
9. The bottom form `J_0 = C 𝓘_0(p, q; 1)` is bounded by the mass (4.7.430). {lean lines 747-748}
10. For `i < ϱ`, `J_(i+1) = C 𝓘_(i+1)(p, q; 1)`, and unequal entries (4.7.432), with `|I| ≥ 1`, give the decay. {lean lines 749-752}

## About this proof
This builds the system of forms that the sieve reads at a real place, from a cut Bessel function. Below the top they are the floor forms with weight `1`, normalised by the constant `C`; the top form is the Gram form of the cell vectors `Ξ(p)`. Apart from `wave(0) = 1` and the positivity of a Gram form, each clause of the local bounds comes from lemmas proved beside it: the two descents, the twisted bound, the mass, the bound for unequal entries, continuity, and the comparison of the top form with orbital integrals. The twisted bound and the bound for unequal entries carry a factor `|I| ≥ 1` that the local bounds drop. Its user builds the Bessel systems of the filling data (4.3.329).

## Not opened
- The proofs of the descents (4.7.433, 4.7.415), the twisted bound (4.7.431), the mass (4.7.430), unequal entries (4.7.432), continuity (4.7.410) and the top inner product (4.7.412).
- The definitions of cut pairs, the size hypotheses of a real place, the floor forms, the floor group, the chart of floor `ϱ`, the frame entries `h` and the norm `‖g‖` of the ball, beyond the words above.
