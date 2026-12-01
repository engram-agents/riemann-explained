## What this proof uses
- Standing assumptions: finite index sets `n`, `m` and `X`, with `n` and `m` nonempty; signs `ε` on `n`, `η` on `m`, and the unitary groups `U(ε)`, `U(η)`; doubled Harish-Chandra parameters `l` for `U(ε)`, `k` for `U(η)`; a group `S`; a homomorphism `π : S → U(ε) × U(η)`, `π(s) = (g, g′)`; a function `φ` on `S`. {lean New.DiscreteSeries.IsLaplaceDatum}
- The hypotheses (8.1.6): `(π, φ)` is a Laplace datum for a real `B` and placements of `X` in `n` and `m`. {lean New.DiscreteSeries.IsLaplaceDatum}
- The size hypotheses, for whole numbers `h` and `w`: `l` and `k` have large gap `h`, and `w ≤ h`. {lean New.HCParam.HasLargeGap}
- The conclusion (8.1.225): for every `s`, with `θ` Laplace's integrand (next line) and `g ⊕ g′` the block sum in `U(ε ⊕ η)` and the operator norm, `‖θ(s)‖ ≤ (2/‖g ⊕ g′‖)^w`. {lean New.DiscreteSeries.IsLaplaceDatum.norm_laplaceIntegrand_le_pow}
- Laplace's integrand (8.1.5): `θ(s) = c_l(g) · conj(c_k(g′)) · exp(−φ(s))`, with `c_l`, `c_k` the discrete series coefficients of `l` and `k`. {lean New.HCParam.laplaceIntegrand} {lean New.HCParam.dsCoeff}
- A Laplace datum (8.1.6, 8.1.2): `l` is steep for `B`; `φ(s)` is the difference of the phases `tr(μ Y) − tr(μ′ Y′)` at `(Y, Y′) = π(s) − 1`, with `μ`, `μ′` the weights of the lowest `K`-types (`K` maximal compact), and `φ` is additive and purely imaginary; the traces of `Y`, `Y′` agree; `μ′` is as on the next line; and the image of `π` contains a diagonal copy of `U(X)`. {lean New.DiscreteSeries.IsLaplaceDatum} {lean New.HCParam.phase}
- Its conditions on `μ′`: on the copy of `X` in `m` the sign `η` is `+1` and `μ′` is `0`; `μ′ ≥ 0` everywhere; and `μ′ ≤ 3B` at every index whose sign differs from that of some other index. {lean New.DiscreteSeries.IsLaplaceDatum}
- Large gap: the entries of `l` are distinct and of the parity of `|n| − 1`, and entries of `l/2` at two indices of opposite signs differ by at least `500 |n|³ + h`; likewise for `k`, `η` and `|m|`. {lean New.HCParam.HasLargeGap}
- The modulus of the integrand (8.1.216): for a Laplace datum `φ` is purely imaginary, so `‖θ(s)‖ = ‖c_l(g)‖ · ‖c_k(g′)‖`. {lean New.DiscreteSeries.IsLaplaceDatum.norm_laplaceIntegrand}
- The block sum (8.1.219): in the operator norm, `‖g ⊕ g′‖` is the larger of `‖g‖` and `‖g′‖`. {lean New.DiscreteSeries.norm_coe_sum_eq_max}
- Coefficients are at most one: if `l` has a gap `h′` (entries of `l/2` at indices of opposite signs differ by at least `h′`; a large gap `h` is the gap `500 |n|³ + h`), then `‖c_l(g)‖ ≤ 1` for every `g` in `U(ε)`. {lean New.DiscreteSeries.norm_dsCoeff_le_one}
- Coefficients decay: for `n` nonempty, `l` with a gap `h′` and a whole number `w ≤ h′`, `‖c_l(g)‖ ≤ (2/‖g‖)^w` for every `g` in `U(ε)`, in the operator norm. {lean New.DiscreteSeries.norm_dsCoeff_le_pow}

## Proof
1. `‖θ(s)‖ = ‖c_l(g)‖ · ‖c_k(g′)‖` (8.1.216), and `‖g ⊕ g′‖` is the larger of `‖g‖` and `‖g′‖` (8.1.219). {lean lines 363-363}
2. If `‖g‖` is the larger, `‖c_k(g′)‖ ≤ 1`, and as `w ≤ h ≤ 500 |n|³ + h`, the gap of `l`, `‖c_l(g)‖ ≤ (2/‖g‖)^w`. {lean lines 364-367}
3. Otherwise `‖g′‖` is the larger, and the same holds with `l`, `g`, `n` and `k`, `g′`, `m` exchanged. {lean lines 368-370}

## About this proof
This is the decay of Laplace's integrand as `‖g ⊕ g′‖` grows. A discrete series coefficient `c_l(g)` has modulus at most `1` and decays like `(2/‖g‖)^w` for every `w` up to the gap of `l`. As the phase is purely imaginary, `‖θ(s)‖` is the product of the two coefficient moduli; bounding the factor at the component of larger norm by its decay and the other by `1` gives the decay of `θ` in the norm of the block sum, which is the larger of the two norms. Its users are the cone with a decaying error (8.1.227), at `w = 18 q`, and the pointwise bounds (8.1.228), at `w = 9 q`, with `q = (|n| + |m|)²`.

## Not opened
- The proofs of the modulus of the integrand (8.1.216), the norm of the block sum (8.1.219) and the two bounds on the coefficients.
- The discrete series coefficients, the lowest `K`-types and steep parameters, beyond the words above.
