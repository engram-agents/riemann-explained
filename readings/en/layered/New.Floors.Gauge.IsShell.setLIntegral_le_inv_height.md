## What this proof uses
- Standing assumptions: a level `F` with group `G` and its Haar measure; a gauge `Γ` with constant `Λ`; a shape with `ϱ` hyperbolic planes and `n = ϱ + 1`; `j ≤ ϱ` and heads `p`, `q` of length `j`; a cut Bessel function `W`; `V ≥ 1` bounding the mass of floor `j`; `f : G → [0, ∞]`; `η ∈ [0, 1]`; and a natural number `r` with `9·10⁷ n⁴ + r ≤ s`, `s` the volume exponent. {lean New.Floors.Gauge.IsShell.setLIntegral_le_inv_height} {lean New.Floors.PlaceData.FloorMassLe} {lean New.Floors.PlaceData.IsCut} {lean New.Floors.PlaceData.volumeExponent}
- Notation: `H` is the head density of `p`, `q`; `Φ(g)` the form majorant and `P(g)` the weighted square product of `p`, `q`, `W` at `g`; `Ω` the shell normalization of `W`. {lean New.Floors.PlaceData.headDensity} {lean New.Floors.PlaceData.formMajorant} {lean New.Floors.Gauge.weightedSquareProduct} {lean New.Floors.PlaceData.shellNormalization}
- A shell `S` of height `h` (4.7.310, 4.7.312) for `Γ`, `p`, `q`, `W`: `1 ≤ h < ∞`, `S` is covered by few position balls, and a large height forces deep vectors. So `h⁻¹ h = 1`. {lean New.Floors.Gauge.IsShell} {lean New.Floors.Gauge.IsShell.inv_height_mul_height}
- The constant of a gauge (4.7.130): `Λ ≥ 1`. {lean New.Floors.Gauge.one_le_loss}
- One shell (4.7.313): let `S` be a shell of height `h`, `q` a head of length `j`, and `c ∈ [0, ∞]` with `f(g)² ≤ c² P(g)` on `S`. Then `H` times the integral of `f` over `S` is at most `c Λ^(2·10⁶ n³) h^(10⁵ n²) Ω`. {lean New.Floors.Gauge.IsShell.setLIntegral_le}
- A remote shell (4.7.314): let `S` be a shell of height `h > Λ^(2400 n²)` and `τ^(800 n²) = h⁻¹`. Then `H` times the integral of `Φ` over `S` is at most `V τ^s Λ^(2·10⁶ n³) h^(10⁵ n²) Ω`. {lean New.Floors.Gauge.IsShell.setLIntegral_formMajorant_le}
- The conclusion (4.7.315): if `f ≤ Φ` everywhere and `f(g)² ≤ (V η^s)² P(g)` on a shell `S` of height `h`, then `H` times the integral of `f` over `S` is at most `h⁻¹ V η^r Λ^(3·10⁸ n⁴) Ω`. {lean New.Floors.Gauge.IsShell.setLIntegral_le_inv_height}

## Proof
1. The height cancels against its inverse: `h⁻¹ h = 1` (4.7.312). {lean lines 183-183}
2. It suffices to find `γ ≤ η` with (a) `γ^(9·10⁷ n⁴) h^(1 + 10⁵ n²) ≤ Λ^(29·10⁷ n⁴)` and (b) `H` times the integral of `f` over `S` at most `V γ^s Λ^(2·10⁶ n³) h^(10⁵ n²) Ω`. {lean lines 184-209}
   1. As `γ ≤ η ≤ 1` and `9·10⁷ n⁴ + r ≤ s`, `γ^s ≤ γ^(9·10⁷ n⁴) η^r`; and `Λ^(29·10⁷ n⁴) Λ^(2·10⁶ n³) ≤ Λ^(3·10⁸ n⁴)`, as `Λ ≥ 1`. {lean lines 193-199}
   2. Multiply the bound (b) by `h⁻¹ h = 1`: the factor `h` raises `h^(10⁵ n²)` to `h^(1 + 10⁵ n²)`, and (a) with sub-step 1 turns the result into the claimed bound. {lean lines 200-209}
3. If `h ≤ Λ^(2400 n²)`, take `γ = η`: (b) is 4.7.313 with `c = V η^s`, and (a) holds, as `η ≤ 1` and `h^(1 + 10⁵ n²) ≤ Λ^(2400 n² (1 + 10⁵ n²)) ≤ Λ^(29·10⁷ n⁴)`, the last as `Λ ≥ 1`. {lean lines 210-214}
4. Otherwise `h > Λ^(2400 n²)`; let `τ = h^(−1/(800 n²))`, so that `τ^(800 n²) = h⁻¹`. {lean lines 215-217}
5. Take `γ = min(η, τ)`, so `γ ≤ η`. For (a): as `γ ≤ τ`, `9·10⁷ n⁴ = 800 n² · 112500 n²`, `h ≥ 1` and `1 + 10⁵ n² ≤ 112500 n²` (as `n ≥ 1`), the left side is at most `(τ^(800 n²) h)^(112500 n²) = (h⁻¹ h)^(112500 n²) = 1 ≤ Λ^(29·10⁷ n⁴)`. {lean lines 218-228}
6. For (b): if `η ≤ τ`, then `γ = η` and 4.7.313 gives it as in step 3; otherwise `γ = τ`; as `f ≤ Φ`, the integral of `f` is at most that of `Φ`, which 4.7.314 bounds. {lean lines 229-233}

## About this proof
The one-shell bound 4.7.313 loses a power `h^(10⁵ n²)` of the height, but the sum over the shells of heights `2^i` in 4.7.316 needs a factor `h⁻¹` instead. This lemma pays for the difference with `9·10⁷ n⁴` of the `s` powers of the gain, keeping `η^r`, and with a factor `Λ^(29·10⁷ n⁴)`. Up to the height `Λ^(2400 n²)`, the height costs only a power of `Λ`, and the gain `η` is kept as it is. Beyond it, 4.7.314, through the deep vectors of a remote shell, supplies the gain `τ = h^(−1/(800 n²))`, and `τ^(9·10⁷ n⁴) = h^(−112500 n²)` outweighs `h^(1 + 10⁵ n²)`. The proof keeps the smaller of the two gains `η` and `τ`.

## Not opened
- The proofs of 4.7.313 and 4.7.314.
- The definitions of the gauge, its positions, the shells, the form majorant, the weighted square product, the head density and the shell normalization, beyond the words above.
