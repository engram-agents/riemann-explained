## What this proof uses
- Standing assumptions: a chart `c` is a `Λ`-algebra map `Λ[[X]] → A_inf`, `Λ = W(F_{p^f})`, sending `X` to a non-unit Teichmüller lift `z` and a series `X^m A + p`, `A` a unit, to `E`, which is `ξ` times a unit; `S` is its image. `τ = [ε^{1/p}] − 1`, `φ` is Frobenius, `θ : A_inf → O_C` is Fontaine's map, and `B⁺ = A_max[1/p]`. {lean New.Lift.Chart.IsPeriodMatrix.exists_frame} {lean New.Lift.Chart} {lean New.Lift.Chart.S} {lean New.Lift.Chart.E} {lean New.Period.tau}
- The bicommutant `S_B`: the `S`-subalgebra of those `y` in `B⁺` whose multiplication commutes with every `S`-linear map `B⁺ → B⁺` that keeps the image of `A_max`. It contains inverses of `p` and of `φ(E)` (`exists_bicommutant_mul_p_eq_one`, `exists_bicommutant_mul_phi_E_eq_one`). {lean New.Lift.Chart.bicommutant} {lean New.Lift.Chart.exists_bicommutant_mul_p_eq_one} {lean New.Lift.Chart.exists_bicommutant_mul_phi_E_eq_one}
- Period matrices (`IsPeriodMatrix`): `U` over `B⁺` has height `h` and factor `v`, a unit of `A_inf`, when `U W = (E τ)^h` for some `W`, `φ(U) = v U F` with `F` over `S_B` left invertible over `B⁺`, `ρ g(U) = U` with `ρ` over `A_inf` for `g` fixing `Λ` and `θ(z)`, and `E^h` dividing `U y` survives applying to the entries of `y` the extension to `B⁺` of an `S`-linear map of `A_inf`. {lean New.Lift.Chart.IsPeriodMatrix} {lean New.Lift.Chart.FixesThetaZ}
- A basis (`exists_basis`): there are `Q` over `A_inf` with `det Q ≠ 0` and `Z` over `S_B` with `U Z = E^h Q`. Each `k` with `U y = E^h k`, `y` over `S_B`, is `Q s` with `s` over `S`; and if `U y = E^h k`, `y` over `B⁺`, `p ∤ δ` and `l Q = δ w`, then `δ` divides `l · k`. {lean New.Lift.Chart.IsPeriodMatrix.exists_basis} {lean New.Lift.Chart.IsPeriodBasis}
- The Frobenius step (`exists_mul_map_eq_frobenius_smul`): for `Q`, `Z` as in the basis, `φ(U) = v U F` with `F` over `S_B`, and an inverse of `φ(E)` in `S_B`, there is `B` over `S` with `Q B = v⁻¹ φ(Q)`. {lean New.Lift.Chart.exists_mul_map_eq_frobenius_smul}
- Frobenius and `p` (`constantCoeff_det_ne_zero`): if `det Q ≠ 0` and `φ(Q) = v Q B` with `v` a unit and `B` over `S`, then `p ∤ det B`. {lean New.Lift.Chart.constantCoeff_det_ne_zero}
- Saturation (`constantCoeff_eq_zero_of_p_dvd_mulVec`): for `Q`, `Z` as in the basis and an inverse of `p` in `S_B`, if `p` divides every entry of `Q s` with `s` over `S`, then `p` divides every entry of `s`. {lean New.Lift.Chart.constantCoeff_eq_zero_of_p_dvd_mulVec}
- Galois over `S` (`exists_eq_mul_smul_of_forall_smul_eq`): if `Z` is over `S_B` and `U Z = E^h Q`, each `g` in `G_p` fixing `S` pointwise gives `ρ` over `A_inf` with `Q = ρ g(Q)`. {lean New.Lift.Chart.IsPeriodMatrix.exists_eq_mul_smul_of_forall_smul_eq}
- The key point (`not_dvd_det_of_frobenius`): suppose `p` divides every entry of `Q s`, `s` over `S`, only if it divides every entry of `s`. If `Q B = ρ φ(Q)` with `p ∤ det B`, and `Q = ρ′ g(Q)` for each `g` fixing `S`, then `p ∤ det Q`. {lean New.Lift.Chart.not_dvd_det_of_frobenius}
- Solutions in the span (`exists_mul_eq_of_mul_eq_smul`): if `det Q ≠ 0`, `p ∤ det Q` and `δ` divides `l · k` as in the basis, then every `U Y = E^h X`, `X` over `A_inf` and `Y` over `B⁺`, has `X = Q L` for some `L` over `A_inf`. {lean New.Lift.Chart.exists_mul_eq_of_mul_eq_smul}
- Dividing `U` (`map_dvd_of_forall_mul_eq_smul_map`): if `U W = (E τ)^h` and every such `X` is `Q L`, then `U = Q Y` for some `Y` over `B⁺`. {lean New.Lift.Chart.map_dvd_of_forall_mul_eq_smul_map}
- The Galois step (`exists_mul_smul_eq_of_fixesThetaZ`): if `U Z = E^h Q` and `g` fixes `Λ` and `θ(z)`, then `U g(Z) = E^h ρ g(Q)` for some `ρ` over `A_inf`. {lean New.Lift.Chart.IsPeriodMatrix.exists_mul_smul_eq_of_fixesThetaZ}
- Injectivity (`mulVec_injective`): a period matrix is injective on vectors over `B⁺`. {lean New.Lift.Chart.IsPeriodMatrix.mulVec_injective}

## Proof
1. Take the basis `Q`, `Z`, a `W` with `U W = (E τ)^h`, an `F` over `S_B` with `φ(U) = v U F`, and inverses of `φ(E)` and of `p` in `S_B`. {lean lines 462-472}
2. The Frobenius step gives `B` over `S` with `Q B = v⁻¹ φ(Q)`, that is `φ(Q) = v Q B`, and so `p ∤ det B`. {lean lines 473-477}
3. By saturation and Galois over `S`, the key point applies: `p ∤ det Q`. {lean lines 478-481}
4. So every solution of `U Y = E^h X` has `X = Q L`; as `U W = E^h τ^h`, there is `L` over `A_inf` with `Q L = τ^h`. {lean lines 482-488}
5. Then `U = Q Y` with `Y` over `B⁺`, and `Q Y Z = U Z = E^h Q` with `det Q ≠ 0` gives `Y Z = E^h`: take `Z′ = Y`. {lean lines 489-497}
6. For `g` fixing `Λ` and `θ(z)`, `U g(Z) = E^h ρ g(Q)` with `ρ g(Q) = Q G`, `G` over `A_inf`, by step 4. So `U g(Z) = E^h Q G = U Z G`, and injectivity of `U` gives `g(Z) = Z G`. {lean lines 498-506}

## About this proof
This is the frame theorem: from a period matrix `U` it builds `Q` over `A_inf`, which spans the crystalline periods up to `E^h`, with a Frobenius matrix `B` over the Breuil–Kisin ring `S`. It is the case of Kisin's theorem on the φ-module of a crystalline lattice that is used, stated for matrices; finite height is not stated. Everything turns on `p ∤ det Q`. Frobenius makes `det B` prime to `p`, saturation and the Galois action make `Q` match it, and then `Q` divides every solution of `U Y = E^h X`. That gives `L`, `Z′` and the Galois matrices `G` by cancelling `Q` or `U`.

## Not opened
- The proofs of the lemmas listed under Uses.
- The definitions of `A_inf`, `A_max`, `B⁺`, Teichmüller lifts, `θ` and the action of `G_p`, beyond the words above.
