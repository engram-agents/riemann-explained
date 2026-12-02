## What this proof uses
- Standing assumptions: a prime `ℓ` and `G_ℓ = Gal(ℚ̄_ℓ/ℚ_ℓ)`; a group `Γ` with a topology and an open embedding into `G_ℓ`; the ring `O` of integers of a finite extension of `ℚ_ℓ`; a lattice `L` over `O` with an action of `Γ`; for each `ℤ_ℓ`-algebra embedding `g` of `O` into `ℂ_ℓ`, finite sets `U g`, `U′ g` of integers. {lean New.Lift.KummerChart.dualDefect_eq_zero_and_dualDefect_le}
- The chart: a Kummer chart of `Γ` over the Witt vectors of `𝔽_{ℓ^f}`, `f` a positive integer, unramified when its ramification index is `1` and the image of the series `ℓ + A · X^(index)` it is built on (`A` a unit) is `z + ℓ`, `z` the image of `X`; its letters `i` are the units of `𝔽_{ℓ^f}`, and `ζ` in `O` has `ζ^(ℓ^f − 1) = 1`. {lean New.Lift.KummerChart.IsUnramified} {lean New.Lift.KummerChart.LetterRoot}
- The jumps at a letter: `U_i` is `0` together with the members of `U g` at the embeddings `g` with `g ζ = θ(ω_i)`, `ω_i` the Teichmüller lift of `i` and `θ` Fontaine's map, and likewise `U′_i`. {lean New.Lift.KummerChart.letterJumps}
- The windows: for natural numbers `η`, `W`, and a natural number `B_i` and a sign `s_i` at each letter, every member of `U_i` lies in `[−η, η]` or `−s_i · [B_i, B_i + W]`, and every member of `U′_i` in `[−η, η]` or `s_i · [B_i, B_i + W]`. {lean New.Lift.FitsWindows}
- The gap at `B_i` within a distance: `ℓ` divides no nonzero integer within that distance of `0`, `B_i` or `−B_i`. {lean New.Lift.NoMultipleNear}
- The hypotheses: for a natural number `c`, `ℓ ≥ 5`, `η ≥ 1`, the chart is unramified, `L` is crystalline with Hodge–Tate jumps in `U′`, and at each letter `B_i + W + η ≤ (ℓ − 3)c`, `6(c + η + W) < B_i`, the gap at `B_i` within `6(c + η + W)`, and the windows. {lean New.Lift.InClass}
- Pairings: for lattices `Y` and `L`, each pairing modulo `ℓ^j` is an `O`-linear form `ψ : Y ⊗ L → O(1)` with `γ ↦ γψ − ψ`, for `γ` in `Γ`, equal to `ℓ^j` times a crystalline cocycle of the Tate dual of `Y ⊗ L`, followed by a map `O → ℤ_ℓ`, linear over `ℤ_ℓ`. {lean New.Lift.Pairing}
- The class and its orthogonal: the class is the crystalline lattices with Hodge–Tate jumps in `U`; a function from `Γ` to `L` is orthogonal to it if its cup product with each crystalline cocycle of each `Y` in the class is a coboundary under every pairing of `Y` and `L`. {lean New.Lift.cupOrthogonal}
- The defect: the length over `O` of the crystalline cocycles of `L` modulo those orthogonal to the class. {lean New.Lift.dualDefect}
- The conclusion (7.6.403): (i) the defect is `0` if all `U g` and `U′ g` avoid `[−c, 0)` or every `U′ g` lies in `[−η, 0]`; (ii) for every natural number `m`, if at most `m` jumps of `L` at each `g`, counted with multiplicity, lie in `[−η, η]`, the defect is at most `11 f (m(c + 1) + rank L · (W + 1))` times the length of `O/ℓ`. {lean New.Lift.KummerChart.dualDefect_eq_zero_and_dualDefect_le}
- Orthogonality (7.6.401): under the hypotheses other than `η ≥ 1`, together with the condition of (i), every crystalline cocycle of `L` is orthogonal to the class. {lean New.Lift.KummerChart.crysCocycles_le_cupOrthogonal_of_no_small_neg_jump}
- Few low jumps (7.6.402): under the hypotheses, the bound (ii) holds for each `m`. {lean New.Lift.KummerChart.dualDefect_le_of_few_low_weights}
- The defect vanishes exactly when every crystalline cocycle of `L` is orthogonal to the class. {lean New.Lift.dualDefect_eq_zero_iff}

## Proof
1. For (i), orthogonality (7.6.401) puts every crystalline cocycle of `L` in the orthogonal, so the defect is `0`; for (ii), few low jumps (7.6.402) gives the bound for each `m`. {lean lines 368-370}

## About this proof
This lemma packages two results under one list of hypotheses, so that its user, the small-loss bound (7.5.49), checks them once and takes either half. The windows keep the jumps of `U` and `U′` near `0` or far out, in windows starting at `±B_i`, all below `(ℓ − 3)c`, and the gap keeps `ℓ` from dividing any nonzero integer near `0` or `±B_i`. Under these conditions the defect is controlled by the low jumps: with no member of `U g` or `U′ g` in `[−c, 0)`, or none of `U′` outside `[−η, 0]`, it vanishes (i); and in any case each of the at most `m` low jumps at an embedding costs at most `c + 1`, and each unit of rank at most `W + 1`, up to the factor `11 f` and the length of `O/ℓ` (ii).

## Not opened
- The proofs of 7.6.401 and 7.6.402.
- The definitions of the Kummer chart, Hodge–Tate jumps, the crystalline class, the cocycles and cup products, beyond the words above.
