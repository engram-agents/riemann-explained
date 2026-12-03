## What this proof uses
- Standing assumptions: a level `F` with group `G` and its Haar measure; a gauge `Γ` with constant `Λ`; a shape with `ϱ` hyperbolic planes and `n = ϱ + 1`; `j ≤ ϱ` and heads `p`, `q` of length `j`; a cut Bessel function `W`; `V ≥ 1` bounding the mass of floor `j`; `f : G → [0, ∞]`; `ε ∈ [0, ∞]`; and a natural number `r` with `9·10⁷ n⁴ + r ≤ s`, `s` the volume exponent. {lean New.Floors.Gauge.lintegral_le_of_shells} {lean New.Floors.PlaceData.FloorMassLe} {lean New.Floors.PlaceData.IsCut} {lean New.Floors.PlaceData.volumeExponent}
- Notation: `H` is the head density of `p`, `q`; `Φ(g)` the form majorant and `P(g)` the weighted square product of `p`, `q`, `W` at `g`; `Ω` the shell normalization of `W`. {lean New.Floors.PlaceData.headDensity} {lean New.Floors.PlaceData.formMajorant} {lean New.Floors.Gauge.weightedSquareProduct} {lean New.Floors.PlaceData.shellNormalization}
- A shell of finite height `h ≥ 1` (4.7.310) for `Γ`, `p`, `q`, `W`: a set covered by few position balls, on which a large height forces deep vectors. A shell lies in the positions of the level (4.7.311). {lean New.Floors.Gauge.IsShell} {lean New.Floors.Gauge.IsShell.subset_positions}
- The constant of a gauge (4.7.129, 4.7.130): `Λ ≥ 2`, so `Λ ≥ 1`. {lean New.Floors.Gauge} {lean New.Floors.Gauge.one_le_loss}
- One position, no gain (4.7.295): at a position `g`, `Φ(g)² ≤ V² P(g)`. {lean New.Floors.Gauge.formMajorant_sq_le_of_floorMassLe}
- One shell (4.7.315): let `S` be a shell of height `h`, `η ≤ 1`, `f ≤ Φ`, and `f(g)² ≤ (V η^s)² P(g)` on `S`. Then `H` times the integral of `f` over `S` is at most `h⁻¹ V η^r Λ^(3·10⁸ n⁴) Ω`. {lean New.Floors.Gauge.IsShell.setLIntegral_le_inv_height}

## Proof
1. The geometric sum of the `2^(−i)` is at most `2`. {lean lines 253-254}
2. Let `B = V min(1, ε)^r Λ^(3·10⁸ n⁴) Ω`. {lean lines 255-255}
3. On each `S_i`, which lies in the positions (4.7.311), `f(g)² ≤ (V min(1, ε)^s)² P(g)`. For `ε < 1` the hypothesis gives it; for `ε ≥ 1` the minimum is `1`, and `f ≤ Φ` with 4.7.295 at that position gives it. {lean lines 256-265}
4. So 4.7.315, with `η = min(1, ε)` and `h = 2^i`, bounds `H` times the integral of `f` over `S_i` by `2^(−i) B`. {lean lines 266-266}
5. The `S_i` cover the support of `f`, so the integral of `f` is at most the sum over `i` of its integrals over `S_i`, and by step 4 `H` times it is at most the sum of the `2^(−i) B`. {lean lines 267-272}
6. By step 1 that sum is at most `2B`, and `2 ≤ Λ ≤ Λ^(10⁸ n⁴)`, as `Λ ≥ 1` and `n ≥ 1`. {lean lines 273-276}
7. `Λ^(10⁸ n⁴) B` is the bound claimed, as `10⁸ + 3·10⁸ = 4·10⁸`. {lean lines 277-279}

## About this proof
The integral of `f` is cut into shells of heights `2^i`. The one-shell bound 4.7.315 gives the `i`-th shell a share `2^(−i)` of one bound `B`, so the shells sum to at most `2B`, and the factor `2` is absorbed into a power of `Λ`. The case split on `ε` supplies 4.7.315's gain hypothesis: below `1` it is assumed, and at `1` or more it is the no-gain bound 4.7.295. Its users 4.7.403 and 4.7.537 apply it at the place `ℂ` (the Lean calls it a real place) and at the finite places, after building the shells there.

## Not opened
- The proofs of 4.7.295, 4.7.311 and 4.7.315.
- The definitions of the gauge, its positions, the shells, the form majorant, the weighted square product, the head density and the shell normalization, beyond the words above.
