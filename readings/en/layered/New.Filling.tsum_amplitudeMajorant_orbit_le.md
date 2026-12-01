## What this proof uses
- Standing assumptions: a CM field `E` with a primitive root of unity of order 5040 and `f` infinite places; admissible filling data `S` of shape `𝔰` over `E`, with prime `N`, level `M`, size parameter `b`, and `k` the rank of `X₀`; classes `c`, `c′`, a reduction `s`, a rank `j ≤ ϱ + 1` and a term `γ`. {lean New.Filling.tsum_amplitudeMajorant_orbit_le}
- The hypotheses: `γ` is over `(c, s, c′)` and has cell rank `j ≠ 0`, and `|𝗀(γ)| ≤ N^f · minorNorm j γ`, with `|𝗀(γ)|` the product of the `|𝗀(γ)|_v` over the infinite places. {lean New.Filling.tsum_amplitudeMajorant_orbit_le} {lean New.Filling.termDiscNorm}
- The conclusion (4.5.464): the cut majorants of the terms of the double coset `U⁰_c γ U⁰_c′` add up to at most `ν · orbitBound j (maxGauge j c c′ γ)`, with `ν` the unipotent covolume. {lean New.Filling.tsum_amplitudeMajorant_orbit_le} {lean New.Filling.unipotentCovolume}
- The orbit bound (4.5.262): `orbitBound j` at a gauge is `τ² (D_j / (n_p (M^(2 i f) · gauge)^k))^(1/2)`, with `i = min ϱ j`, `τ = tailScale`, `D_j` the second moment of cell rank `j` and `n_p = pairCountScale`. {lean New.Filling.orbitBound} {lean New.Filling.tailScale} {lean New.Filling.cellRankSecondMoment} {lean New.Filling.pairCountScale}
- The gauges (4.5.95, 4.5.94): for `γ` of cell rank `j`, `maxGauge j c c′ γ` is the larger of `|𝗀(γ)|` and `N^f · minorNorm j γ`, divided by the two isotropic-row indices of the term, and `minorGauge j c c′ γ` is `N^f · minorNorm j γ` divided by the same indices. {lean New.Filling.HasCellRank.maxGauge_eq} {lean New.Filling.HasCellRank.minorGauge_eq}
- Positivity: `τ ≥ 2` (4.4.195), `ν > 0` (4.4.80), `b > 0` (4.4.194), the identity second moment and `D_j` are `≥ 0` (4.4.197, 4.5.265), and `maxGauge` is positive for a term of cell rank `j` over `(c, s, c′)` (4.5.331). {lean New.Filling.two_le_tailScale} {lean New.Filling.unipotentCovolume_pos} {lean New.Filling.b_pos} {lean New.Filling.identitySecondMoment_nonneg} {lean New.Filling.cellRankSecondMoment_nonneg} {lean New.Filling.maxGauge_pos}
- Schur's test (4.5.461): for `γ` over `(c, s, c′)` of cell rank `j ≠ 0`, the square of the orbit sum of the cut majorants is at most `(ν #coord τ² (b^13/M²)^(i k f))² (N^f / minorGauge)^k`, `#coord` the number of Bessel coordinates. {lean New.Filling.sq_tsum_amplitudeMajorant_doubleCoset_le}
- Three inequalities: `τ^4 = b^(k f)` for admissible data (4.4.190); `b^13/M² ≤ 1/(b^4 M)` (4.5.463); and, for `j ≠ 0`, `τ^8/(τ^32)^i` times the identity second moment is at most `D_j` (4.5.462). {lean New.Filling.tailScale_pow_four} {lean New.Filling.b_pow_div_M_sq_le} {lean New.Filling.div_tailScale_pow_mul_identitySecondMoment_le_cellRankSecondMoment}

## Proof
1. As `|𝗀(γ)| ≤ N^f · minorNorm j γ`, the maximal gauge of `γ` equals its minor gauge (4.5.95, 4.5.94), which is positive (4.5.331). {lean lines 969-977}
2. Both sides are nonnegative, so it suffices to compare squares; Schur's test (4.5.461) bounds the square of the left side, and it remains to bound its right side by `(ν · orbitBound j (minorGauge))²`. {lean lines 978-979}
3. Admissibility bounds `#coord` by `b^(2 k f)`, which is `τ^8` (4.4.190); and `(τ^32)^i = ((b^4)^(i k f))²`. {lean lines 980-988}
4. Expand the square of the orbit bound; insert `b^13/M² ≤ 1/(b^4 M)` (4.5.463), the bound `τ^8/(τ^32)^i · (identity second moment) ≤ D_j` (4.5.462) and step 3. {lean lines 989-996}
5. What is left is an identity, by the definitions of the identity second moment, the source dimension and `n_p`. {lean lines 997-1001}

## About this proof
This turns Schur's test for one orbit (4.5.461), stated with the minor gauge and explicit powers of `b`, `M` and `τ`, into the orbit bound at the maximal gauge. The hypothesis `|𝗀(γ)| ≤ N^f · minorNorm j γ` makes the two gauges equal. The rest is bookkeeping with three inequalities: the number of Bessel coordinates is at most `τ^8`, the factor `b^13/M²` is at most `1/(b^4 M)`, and the identity second moment, scaled by `τ^8/(τ^32)^i`, is at most `D_j`. Its user is Schur's test for one block (4.5.520).

## Not opened
- The proofs of Schur's test (4.5.461) and of the three inequalities.
- The definitions of the amplitude majorant, the gauges, the isotropic-row indices, the second moments, `n_p` and the source dimension, beyond the words above.
