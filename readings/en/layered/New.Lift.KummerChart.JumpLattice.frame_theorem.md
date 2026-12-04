## What this proof uses
- A lattice with jump sets over a Kummer chart: a lattice `L` is a finite free module over a coefficient ring `O` with an action of the group `Γ`, which maps to the Galois group `G_p` of `ℚ_p` with open image; it is crystalline over `Γ′` and has, for each letter, a finite set holding its Hodge–Tate jumps. Everything below lives in `W(C♭) ⊗ L`. {lean New.Lift.KummerChart.JumpLattice}
- The chart's ring `S`, `E` and subgroup `Γ′`: a Kummer chart is a subring `S = Λ⟦z⟧` of `A_inf`, `Λ` the Witt vectors of a finite field, with `E = z^ν u + p` in `S` (`u` a unit power series, `ν` the chart's ramification index), a unit times a generator of the kernel of Fontaine's map `θ`. With it comes a subgroup `Γ′` of `Γ`, of index prime to `p`, whose image fixes `Λ` and `θ(z)`. {lean New.Lift.KummerChart} {lean New.Lift.Chart}
- The Frobenius `φ`: the element `(1, id)` of `ℤ × Γ`, which acts on `A_inf` and `W(C♭)` as the Frobenius and on `W(C♭) ⊗ L` semilinearly. {lean New.Lift.FrobGroup.φ}
- `τ`: the element `[ε^{1/p}] − 1` of `A_inf`, with `[·]` the Teichmüller lift and `ε = (1, ζ_p, ζ_{p²}, …)` in `O♭`. {lean New.Period.tau}
- The jump bound `b` of `L`: the least `b ≥ 0` such that every Hodge–Tate jump of `L`, as a representation of `Γ′`, lies in `[−b, b]`. {lean New.Lift.KummerChart.JumpLattice.jumpBound}
- The period rings `B⁺` and `B_max`: `B⁺ = A_max[1/p]`, and `B_max` is `B⁺` with `[ε] − 1` inverted (Colmez's ring). Both map to `B_dR`. {lean New.Period.BPlus} {lean New.Period.Bmax}
- The forms of `L` and its crystalline forms: a form is an `A_inf`-linear map `μ : W(C♭) ⊗ L → B_dR` with `μ(1 ⊗ g y) = g μ(1 ⊗ y)` for `y` in `L` and `g` in `Γ′`. It is crystalline if its restriction to `1 ⊗ L` comes from a `ℤ_p`-linear map of `L` into `B_max`. {lean New.Lift.KummerChart.JumpLattice.forms} {lean New.Lift.KummerChart.JumpLattice.crysForms}
- `A_inf ⊗ L`: the `A_inf`-span, in `W(C♭) ⊗ L`, of the vectors `1 ⊗ y` with `y` in `L`. {lean New.Lift.KummerChart.JumpLattice.ainfLattice}
- The Kisin lattice `𝔄`: the `v` in `A_inf[1/τ] ⊗ L` (some power of `τ` carries `v` into `A_inf ⊗ L`) with `μ(φ^n v)` in `B_dR⁺` for every form `μ` and every `n ≥ 1`. {lean New.Lift.KummerChart.JumpLattice.kisinAinf}
- The value-field points `V(Q)`: for an `A_inf`-submodule `Q` of `W(C♭) ⊗ L`, the `S`-module of the `v` in `Q` on which every form takes values in the field `𝒦₀`, a subfield of `B_dR` that contains `S`. {lean New.Lift.KummerChart.JumpLattice.valueFieldPoints} {lean New.Lift.KummerChart.valueField}
- The bicommutant `S_B`: the elements of `B⁺` whose multiplication commutes with every `S`-linear map of `B⁺` that keeps the image of `A_max`. {lean New.Lift.Chart.bicommutant}
- The Kisin module `𝔐 = V(𝔄)`: the value-field points of the Kisin lattice, an `S`-module. {lean New.Lift.KummerChart.JumpLattice.kisinModule}
- `F`: the `v` in `W(C♭) ⊗ L` that some non-zero-divisor of `A_inf` multiplies into `A_inf ⊗ L`. {lean New.Lift.KummerChart.JumpLattice.fracSpan}
- `φ^l 𝔄`: the image of the Kisin lattice under `φ^l`, that is, the `v` in `W(C♭) ⊗ L` with `φ^{−l} v` in `𝔄`. {lean New.Lift.KummerChart.JumpLattice.frobKisinAinf}
- `Fil^A`: the step `A` of the filtration of `B_dR`, that is, `B_dR⁺` times the `A`-th power of the period of `B_dR`. {lean New.Period.hodgeFil}
- A frame of `L`: vectors `n_i`, one for each index of a basis of `L`, such that `τ^b n_i` is the vector of `A_inf ⊗ L` whose coordinates are the column `i` of a matrix `P` over `A_inf`. The matrix `P` is built, with others, from a period matrix of `L`. {lean New.Lift.KummerChart.JumpLattice.Frame}
- Frames exist: every lattice with jump sets has a frame. {lean New.Lift.KummerChart.JumpLattice.nonempty_frame}
- The frame spans `𝔄`: the `n_i` span `𝔄` over `A_inf`. {lean New.Lift.KummerChart.JumpLattice.Frame.span_n_eq_kisinAinf}
- The frame spans `𝔐`: the `n_i` span `𝔐` over `S`. {lean New.Lift.KummerChart.JumpLattice.Frame.span_n_eq_kisinModule}
- The frame is independent: the `n_i` are linearly independent over `A_inf`, because the crystalline forms detect the coefficients. {lean New.Lift.KummerChart.JumpLattice.Frame.linearIndependent_n}
- (a) from a frame: given a frame of `L`, property (a) of step 1.1 holds. {lean New.Lift.KummerChart.JumpLattice.Frame.sum_map_smul_eq_zero_of_sum_smul_eq_zero}
- (b) from a frame: given a frame of `L`, property (b) of step 1.2 holds. {lean New.Lift.KummerChart.JumpLattice.Frame.pow_smul_mem_span_of_mem_valueFieldPoints}
- (d) from a frame: given a frame of `L`, property (d) of step 1.4 holds. {lean New.Lift.KummerChart.JumpLattice.Frame.exists_mem_bicommutant_of_mem_kisinModule}
- (e) from a frame: given a frame of `L`, property (e) of step 1.5 holds. {lean New.Lift.KummerChart.JumpLattice.Frame.mem_smul_kisinAinf_of_forall_crysForms}
- (f) from a frame: given a frame of `L`, property (f) of step 1.6 holds. {lean New.Lift.KummerChart.JumpLattice.Frame.tau_pow_smul_mem_ainfLattice_of_mem_kisinAinf}
- (g) from a frame: given a frame of `L`, property (g) of step 1.7 holds. {lean New.Lift.KummerChart.JumpLattice.Frame.tau_pow_smul_mem_kisinAinf_of_mem_ainfLattice}
- (h) from a frame: given a frame of `L`, property (h) of step 1.8 holds. {lean New.Lift.KummerChart.JumpLattice.Frame.frobEUnit_pow_smul_phi_smul_mem_kisinModule}

## Proof
1. The nine properties in full; the statement shortens (a), (b), (e) and (i) and names them, and these are the full forms. {lean New.Lift.KummerChart.JumpLattice.FrameProperties}
   1. (a) An `S`-linear map `π : A_inf → S` carries a relation `Σ c_i y_i = 0`, with `c_i` in `A_inf` and `y_i` in `V(F)`, to the relation `Σ π(c_i) y_i = 0`. {lean lines 685-690}
   2. (b) For natural numbers `l`, `A`, `δ` with `3ν ≤ p^l` and `νA ≤ p^l δ`, `p^{4δ} V(φ^l 𝔄)` lies in the `S`-span of the `y` in `V(φ^l 𝔄)` with `g μ(y) − μ(y)` in `Fil^A` for every form `μ` and every `g` in `Γ′`. {lean lines 691-699}
   3. (c) `𝔄 = A_inf 𝔐`: the Kisin lattice is the `A_inf`-span of the Kisin module. {lean lines 700-701}
   4. (d) For a crystalline form `μ` and `y` in `𝔐`, `E^b μ(y)` is the image in `B_dR` of an element of `S_B`. {lean lines 702-706}
   5. (e) Let `w` in `A_inf` be such that, for every `m` and every `r` in `A_inf`, if `w` divides `E^m r` in `B⁺` then `w` divides `r`. Then a `y` in `𝔄` with `E^n μ(y)` in `B⁺ w` for one `n` and every crystalline form `μ` lies in `w 𝔄`. {lean lines 707-714}
   6. (f) `τ^b 𝔄 ⊂ A_inf ⊗ L`. {lean lines 715-716}
   7. (g) `τ^b (A_inf ⊗ L) ⊂ 𝔄`. {lean lines 717-718}
   8. (h) `E^b φ(𝔐) ⊂ 𝔐`, with `E` acting through its image in `W(C♭)`, where it is a unit. {lean lines 719-722}
   9. (i) Some `rank L` vectors, linearly independent over `A_inf`, span `𝔐` over `S` and `𝔄` over `A_inf`. {lean lines 723-729}
2. Take a frame of `L`, with vectors `n_i`; frames exist. Every property is read off it. {lean lines 736-740}
3. The `n_i` span `𝔐` over `S` and `𝔄` over `A_inf`, and are linearly independent over `A_inf`: that is (i). So the `A_inf`-span of `𝔐` is the `A_inf`-span of the `n_i`, which is `𝔄`: that is (c). {lean lines 744-745} {lean lines 752-753}
4. Each of (a), (b), (d), (e), (f), (g) and (h) is the frame lemma of the same letter, a computation in the coordinates the `n_i` give. {lean lines 741-743} {lean lines 746-751}

## About this proof
The frame theorem collects what the Kisin lattice `𝔄` and the Kisin module `𝔐` of a lattice look like over a Kummer chart. It is one theorem with nine conclusions, so the statement names each one and step 1 gives each in full. The heart of it is (i): one set of vectors is a basis of `𝔐` over `S` and of `𝔄` over `A_inf` at once. The proof does no new mathematics. It takes a frame, a basis built from a period matrix of `L`, and reads every property off the frame's coordinates; the work is in the frame lemmas. This gives part of Kisin's theorem: (h) shows `E^b φ(𝔐) ⊂ 𝔐`, but not the finite-height inclusion `E^n 𝔐 ⊂ S φ(𝔐)`.

## Not opened
- How a frame is built from a period matrix of `L`, and why every lattice has one.
- The proofs of the frame lemmas for (a), (b), (d), (e), (f), (g) and (h), and of the spanning and independence of the `n_i`.
- Why `S_B` is the closure of `S[E/p]` in `B⁺`, and what the field `𝒦₀` is.
- The finite-height inclusion of Kisin's theorem, which this theorem does not give.
