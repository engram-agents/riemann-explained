## What this proof uses
- Standing assumptions: finite index sets `n`, `m` and `X`, with `n` and `m` nonempty; signs `ε` on `n`, `η` on `m`, and the unitary groups `U(ε)`, `U(η)`; doubled Harish-Chandra parameters `l` for `U(ε)`, `k` for `U(η)`; a group `S`; a homomorphism `π : S → U(ε) × U(η)`, `π(s) = (g, g′)`; a function `φ` on `S`. {lean New.DiscreteSeries.IsLaplaceDatum}
- The hypotheses: `(π, φ)` is a Laplace datum (8.1.6) for a real `B` and placements of `X` in `n` and `m`; for whole numbers `L`, `h` and reals `β`, `T`, `δ`, `l` and `k` have gaps `500 |n|³ + h` and `500 |m|³ + h`, `L` bounds the absolute values of their entries, `|n| + |m| + L ≤ β`, `log β ≥ 1`, `T = (|n| + |m|)² log β` and `δ T ≤ 10⁻¹²`. {lean New.DiscreteSeries.IsLaplaceDatum.norm_laplaceIntegrand_le_mul_re_add_of_near} {lean New.HCParam.HasLargeGap}
- The point: `s ∈ S`, with `g − 1` and `g′ − 1` of Frobenius norm at most `δ`. {lean New.DiscreteSeries.IsLaplaceDatum.norm_laplaceIntegrand_le_mul_re_add_of_near}
- The conclusion (8.1.223): with `θ` Laplace's integrand (next line), `‖θ(s)‖ ≤ 2 Re θ(s) + 12 exp(−100 T)`. {lean New.DiscreteSeries.IsLaplaceDatum.norm_laplaceIntegrand_le_mul_re_add_of_near}
- Laplace's integrand (8.1.5): `θ(s) = c_l(g) · conj(c_k(g′)) · exp(−φ(s))`, with `c_l`, `c_k` the discrete series coefficients of `l` and `k`. {lean New.HCParam.laplaceIntegrand} {lean New.HCParam.dsCoeff}
- The phase at the logarithm (8.1.25, 8.1.2): for a Laplace datum, `φ(s) = tr(μ (g − 1)) − tr(μ′ (g′ − 1))`, `μ`, `μ′` the weights of the lowest `K`-types; if `g − 1` and `g′ − 1` have Frobenius norm at most `1/2`, then also `φ(s) = tr(μ log g) − tr(μ′ log g′)`, with `log g = log(1 + (g − 1))`. {lean New.DiscreteSeries.IsLaplaceDatum.phase_logOneAdd} {lean New.HCParam.phase} {lean New.DiscreteSeries.logOneAdd}
- The conjugate coefficient: if `k` has a gap, so does `−k`, and `c_{−k}(g′)` is the complex conjugate of `c_k(g′)`. {lean New.dsCoeff_neg} {lean New.HCParam.HasGap.neg}
- Gaussian shape (8.1.210): if a parameter `l` for `U(ε)` on `r ≥ 1` indices has gap `500 r³ + h` and entries at most `L` in absolute value, `T ≥ 1`, `T ≥ r²`, `T ≥ r² log(r + L + 1)` and `δ T ≤ 10⁻¹²`, then for `g ∈ U(ε)` with `g − 1` of Frobenius norm at most `δ` the ratio `c_l(g) / exp(tr(μ log g))` is within `ϱ/10 + exp(−100 T)` of some `ϱ ∈ [0, 1]`. {lean New.DiscreteSeries.exists_norm_dsCoeff_div_cexp_sub_le}
- A product (8.1.211): for `ϱ, σ, w ∈ [0, 1]`, if `u` is within `ϱ/10 + w` of `ϱ` and `v` within `σ/10 + w` of `σ`, then `u v` is within `0.21 ϱ σ + 4 w` of `ϱ σ`. {lean New.DiscreteSeries.norm_mul_sub_mul_le}
- The cone (8.1.212): a complex number `z` within `0.21 p + 4 w` of a real `p ≥ 0` has `‖z‖ ≤ 2 Re z + 12 w`. {lean New.DiscreteSeries.norm_le_two_mul_re_add}

## Proof
1. As `|n|, |m| ≥ 1` and `log β ≥ 1`, `T ≥ 1`, so `δ ≤ 1/2`; and for `r = |n|` and `r = |m|`, `r² ≤ T` and `r² log(r + L + 1) ≤ T`, as `r + 1 ≤ |n| + |m|` and `r + L + 1 ≤ β`. {lean lines 279-292}
2. By the phase at the logarithm and the conjugate coefficient, `θ(s)` is the product of `c_l(g) / exp(tr(μ log g))` and `c_{−k}(g′) / exp(tr(ν log g′))`, `ν = −μ′` the weights of the lowest `K`-type of `−k`. {lean lines 293-303}
3. Gaussian shape, for `l` at `g` and for `−k` at `g′`, puts the two ratios within `ϱ/10 + w` of `ϱ` and within `σ/10 + w` of `σ`, for some `ϱ, σ ∈ [0, 1]` and `w = exp(−100 T)`. {lean lines 304-307}
4. As `w ∈ [0, 1]`, the product is within `0.21 ϱ σ + 4 w` of `ϱ σ ≥ 0` (8.1.211), and the cone (8.1.212) gives the bound. {lean lines 308-311}

## About this proof
This is the cone bound for Laplace's integrand when both components of `π(s)` are within `δ` of the identity. Rewriting the phase `φ(s)` through matrix logarithms splits `θ(s)` into two ratios, each a discrete series coefficient divided by its phase at `log g` or `log g′`. The Gaussian shape puts each ratio near a number in `[0, 1]`, up to a tenth of that number and `exp(−100 T)`, and two elementary estimates turn the product of the two into the cone. Its user is the cone at every point (8.1.224), which reduces to this case by localization.

## Not opened
- The proofs of 8.1.25, 8.1.210, 8.1.211 and 8.1.212, of `c_{−k} = conj(c_k)`, and of `ν = −μ′` (for a parameter with a gap).
- The definitions of the Laplace datum, the discrete series coefficients, the lowest `K`-types and the matrix logarithm, beyond the words above.
