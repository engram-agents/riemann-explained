## What this proof uses
- Standing assumptions: a prime `ℓ` and `G_ℓ = Gal(ℚ̄_ℓ/ℚ_ℓ)`; a group `Γ` with an open embedding into `G_ℓ`, of index `[G_ℓ : Γ]`; the ring `O` of integers of a finite Galois extension of `ℚ_ℓ`; a lattice `L` over `O` with an action of `Γ`; for each embedding `g` of `O` into `ℂ_ℓ`, finite sets `U g`, `U′ g` of integers. {lean New.Selmer.normLength_dualDefect_le_of_noMultipleNear}
- The sizes: `Q, m, h, G, b, δ, η, W` meet `CrystallineSizes`, the explicit form of `0 < Q`, `Q² ≪ h`, `m ≪ h`, `W Q ≪ h`, `h³ ≪ G`, `h³ G ≪ b`, `Q η ≪ h³`, `2 log(4b) < m` and `δ < η`, where `A ≪ B` stands for `99A ≤ B` with the lower-order terms the Lean adds. {lean New.Selmer.CrystallineSizes}
- The chart: a Kummer chart of `Γ` that is unramified, with residue degree `f = [G_ℓ : Γ]`, and `ζ` in `O` with `ζ^(ℓ^f − 1) = 1`; its letters `i` are the units of `𝔽_{ℓ^f}`, and `ω_i` is the root of unity that Fontaine's `θ` gives the Teichmüller lift of `i`. {lean New.Lift.KummerChart.IsUnramified} {lean New.Lift.KummerChart.LetterRoot}
- The jumps at a letter: `U_i` is `0` together with the members of `U g` at the embeddings `g` with `g ζ = ω_i`, and likewise `U′_i`. {lean New.Lift.KummerChart.letterJumps}
- The windows: for a predicate `T` and signs `ε_i` on the letters, with `A_i = b + δ` if `T i` and `A_i = G + δ` otherwise, `U_i` lies in `[−η, η] ∪ −ε_i · [A_i, A_i + W]` and `U′_i` lies in `[−η, η] ∪ ε_i · [A_i, A_i + W]`. {lean New.Lift.FitsWindows}
- The lattice: `L` is crystalline with Hodge–Tate jumps in `U′`; and either the negative members of all `U g` and `U′ g` are at most `−h/2` and at most `μ` jumps of `L` at each `g`, counted with multiplicity, lie in `[−η, η]`, or every `U′ g` lies in `[−η, 0]`. {lean New.Lift.InClass} {lean New.Selmer.HasFewLowJumps}
- The numbers: `ℓ ≥ 7`, `2b < ℓ(λ + 1)`, `λ < h³` and `2λ < KQ + Q`; and the gap, at each letter `i`: `ℓ` divides no nonzero integer within `6(2(λ + 1) + η + W)` of `0` or `±A_i`. {lean New.Lift.NoMultipleNear}
- The conclusion (7.5.49): the defect of `L` for the crystalline class with jumps in `U`, normalised so that `O/ℓ` has length `1`, is at most `[G_ℓ : Γ] · y` for any `y ≥ 10⁵ (rank L · K m + μ λ)`. {lean New.Selmer.normLength_dualDefect_le_of_noMultipleNear}
- The defect: the length of the crystalline cocycles of `L` modulo those orthogonal, under cup products, to the crystalline cocycles of all lattices in the class. {lean New.Lift.dualDefect}
- The defect at generic primes (7.6.403): let the embedding of `Γ` be open, the chart unramified, `ℓ ≥ 5`, `η ≥ 1`, `L` crystalline with jumps in `U′`, and at each letter `B_i + W + η ≤ (ℓ − 3)c`, `6(c + η + W) < B_i`, the gap within `6(c + η + W)` of `0` and `±B_i`, and the windows above with `B_i` for `A_i`. {lean New.Lift.KummerChart.dualDefect_eq_zero_and_dualDefect_le}
- Its conclusion: (i) the defect is `0` if all `U g` and `U′ g` avoid `[−c, 0)` or every `U′ g` lies in `[−η, 0]`; (ii) if at most `n` jumps of `L` at each `g`, counted with multiplicity, lie in `[−η, η]`, the defect is at most `11 f (n(c + 1) + rank L · (W + 1))` times the length of `O/ℓ`. {lean New.Lift.KummerChart.dualDefect_eq_zero_and_dualDefect_le}
- A logarithm (7.5.39): if `H ≤ 4b` and `2 log(4b) < m`, then `⌊log_ℓ H⌋ < m`. {lean New.Selmer.natLog_lt_of_two_mul_log_lt}
- Normalised length: it multiplies a length by the valuation of a uniformiser, normalised by `v(ℓ) = 1`, so it is additive, takes `n` times a length to `n` times its value, and takes the length of `O/ℓ` to `1`. {lean New.CoeffRing.normLength} {lean New.CoeffRing.normLength_natCast_mul}

## Proof
1. Unpack the sizes: `0 < Q`, `99(Q² + (W + 1)Q + Q + W + m) ≤ h`, `99h³ ≤ G`, `99(Gh³ + G) ≤ b`, `2 log(4b) < m`, `δ < η` and `99((η + W)Q + η + h) ≤ h³`. {lean lines 506-508}
2. Put `c = 2(λ + 1)`. At each letter, `A_i + W + η ≤ (ℓ − 3)c` and `6(c + η + W) < A_i`, from `2b < ℓ(λ + 1)`, `ℓ ≥ 7`, `λ < h³` and the sizes. {lean lines 509-514}
3. The defect at generic primes applies with this `c`, `B_i = A_i` and the signs `ε_i`: `ℓ ≥ 5` as `ℓ ≥ 7`, and `η ≥ 1` as `δ < η`. It gives (i) and (ii). {lean lines 515-521}
4. If `λ ≥ ⌊h/5⌋` and `L` has at most `μ` low jumps: then `W + 1 ≤ K` from `2λ < KQ + Q` and `99(W + 1)Q ≤ h`, and `m ≥ 1` by 7.5.39 with `H = 0`, so `11 f (μ(c + 1) + rank L · (W + 1)) ≤ f · 10⁵ (rank L · K m + μ λ)`. {lean lines 522-533}
5. So (ii) with `n = μ`, the length of `O/ℓ` normalised to `1` and `f = [G_ℓ : Γ]` give the bound. {lean lines 534-536}
6. Otherwise, with few low jumps, `λ < ⌊h/5⌋`, so a negative `u` in some `U g` or `U′ g` has `2u ≤ −h < −2c` and avoids `[−c, 0)`; without them every `U′ g` lies in `[−η, 0]`. Either way (i) makes the defect `0`. {lean lines 537-545}

## About this proof
This is the small-loss case of the defect bound (7.5.50): `λ < h³`, and `ℓ` divides no nonzero integer near `0` or the window starts `±A_i`. All the work is in the defect at generic primes (7.6.403), applied with `c = 2(λ + 1)`; this proof checks its numerical conditions and fits its bound into the target. The windows sit below `(ℓ − 3)c` and far above `6(c + η + W)`, by the sizes. If `λ ≥ ⌊h/5⌋` and `L` has at most `μ` low jumps, bound (ii) with `n = μ` is at most `10⁵ f (rank L · K m + μ λ)`, since `c + 1 ≤ 6λ`, `W + 1 ≤ K` and `m ≥ 1`. In every other case the defect vanishes by (i): either `U′` lies in `[−η, 0]`, or `λ` is small against `h` and every negative jump lies below `−h/2`, beyond `−c`. Its user is the defect bound under the crystalline sizes (7.5.50).

## Not opened
- The proofs of 7.6.403 and 7.5.39.
- The definitions of the crystalline class, the cocycles and cup products, the Kummer chart and its letters, `CrystallineSizes`, the windows, few low jumps and the gap, beyond the words above.
