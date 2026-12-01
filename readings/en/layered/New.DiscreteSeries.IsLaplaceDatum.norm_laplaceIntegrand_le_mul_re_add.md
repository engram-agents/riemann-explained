## What this proof uses
- Standing assumptions: finite index sets `n`, `m` and `X`, with `n` and `m` nonempty; signs `ε` on `n`, `η` on `m`, and the unitary groups `U(ε)`, `U(η)`; doubled Harish-Chandra parameters `l` for `U(ε)`, `k` for `U(η)`; a group `S`; a homomorphism `π : S → U(ε) × U(η)`, `π(s) = (g, g′)`; a function `φ` on `S`. {lean New.DiscreteSeries.IsLaplaceDatum}
- The hypotheses (8.1.6): `(π, φ)` is a Laplace datum for a real `B` and placements of `X` in `n` and `m`, and `B ≥ 1`. {lean New.DiscreteSeries.IsLaplaceDatum}
- The size hypotheses, for whole numbers `L`, `h` and reals `β`, `T`, with `q = (|n| + |m|)²`: `l` and `k` have large gap `h`; `L` bounds the absolute values of the entries of `l` and of `k`; `|n| + |m| + L ≤ β` and `log β ≥ 1`; `T = q log β` and `h ≥ 10³⁰ T³`. {lean New.HCParam.HasLargeGap}
- The conclusion (8.1.224): for every `s`, with `θ` Laplace's integrand (next line), `‖θ(s)‖ ≤ 2 Re θ(s) + 12 exp(−100 T)`. {lean New.DiscreteSeries.IsLaplaceDatum.norm_laplaceIntegrand_le_mul_re_add}
- Laplace's integrand (8.1.5): `θ(s) = c_l(g) · conj(c_k(g′)) · exp(−φ(s))`, with `c_l`, `c_k` the discrete series coefficients of `l` and `k`. {lean New.HCParam.laplaceIntegrand} {lean New.HCParam.dsCoeff}
- A Laplace datum (8.1.6, 8.1.2): `l` is steep for `B`; `φ(s)` is the difference of the phases `tr(μ Y) − tr(μ′ Y′)` at `(Y, Y′) = π(s) − 1`, with `μ`, `μ′` the weights of the lowest `K`-types (`K` maximal compact), and `φ` is additive and purely imaginary; the traces of `Y`, `Y′` agree; `μ′` is as on the next line; and the image of `π` contains a diagonal copy of `U(X)`. {lean New.DiscreteSeries.IsLaplaceDatum} {lean New.HCParam.phase}
- Its conditions on `μ′`: on the copy of `X` in `m` the sign `η` is `+1` and `μ′` is `0`; `μ′ ≥ 0` everywhere; and `μ′ ≤ 3B` at every index whose sign differs from that of some other index. {lean New.DiscreteSeries.IsLaplaceDatum}
- Large gap: the entries of `l` are distinct and of the parity of `|n| − 1`, and entries of `l/2` at two indices of opposite signs differ by at least `500 |n|³ + h`; likewise for `k`, `η` and `|m|`. {lean New.HCParam.HasLargeGap}
- The noncompact part (8.1.7): for signs `ε`, the noncompact part of a matrix keeps its entries at pairs of indices of opposite signs and is zero elsewhere. {lean New.DiscreteSeries.noncompactPart}
- Localization (8.1.43, 8.1.4): for a Laplace datum with `B ≥ 1` and a real `r` with `0 < r ≤ 1/6`, if the noncompact parts `y`, `y′` of `g`, `g′` have `‖y‖² + ‖y′‖² ≤ r²` in the Frobenius norm, then `θ(s) = θ(s′)` for some `s′` at which both components of `π(s′) − 1` have Frobenius norm at most `4 r`. {lean New.DiscreteSeries.IsLaplaceDatum.exists_laplaceIntegrand_eq_and_norm_subOnePair_le} {lean New.DiscreteSeries.subOnePair}
- Near the identity (8.1.223): for a Laplace datum, large gaps `h`, the bound `L`, `|n| + |m| + L ≤ β`, `log β ≥ 1`, `T = q log β` and a real `δ` with `δ T ≤ 10⁻¹²`, if `g − 1` and `g′ − 1` have Frobenius norm at most `δ`, then `‖θ(s)‖ ≤ 2 Re θ(s) + 12 exp(−100 T)`. {lean New.DiscreteSeries.IsLaplaceDatum.norm_laplaceIntegrand_le_mul_re_add_of_near}
- Away from the maximal compact subgroup (8.1.217): for a Laplace datum, large gaps `h`, reals `T ≥ 1` and `ρ` with `T ρ = 10⁻¹³`, and `h ≥ 10³⁰ T³`, if the noncompact parts `y`, `y′` of `g`, `g′` have `‖y‖² + ‖y′‖² ≥ ρ²` in the Frobenius norm, then `‖θ(s)‖ ≤ exp(−100 T)`. {lean New.DiscreteSeries.IsLaplaceDatum.norm_laplaceIntegrand_le_of_far}

## Proof
1. As `n` is nonempty, `|n| + |m| ≥ 1`; with `log β ≥ 1`, this gives `T ≥ 1`. {lean lines 327-329}
2. Take `ρ = 10⁻¹³ / T`, so `T ρ = 10⁻¹³`, and split on whether the noncompact parts `y`, `y′` of `g`, `g′` (their entries joining indices of opposite signs) have `‖y‖² + ‖y′‖² ≤ ρ²`. {lean lines 330-332}
3. If so, `0 < ρ ≤ 1/6` (as `T ≥ 1`), and localization (8.1.43) gives an `s′` with `θ(s′) = θ(s)` at which both components of `π(s′) − 1` have Frobenius norm at most `4 ρ`. {lean lines 333-340}
4. Near the identity (8.1.223) at `s′`, with `δ = 4 ρ` and `δ T = 4 · 10⁻¹³ ≤ 10⁻¹²`, gives the claim. {lean lines 341-342}
5. Otherwise, away from the maximal compact subgroup (8.1.217), `‖θ(s)‖ ≤ exp(−100 T)`; as `−Re θ(s) ≤ ‖θ(s)‖`, `‖θ(s)‖ − 2 Re θ(s) ≤ 3 ‖θ(s)‖ ≤ 3 exp(−100 T) ≤ 12 exp(−100 T)`. {lean lines 343-347}

## About this proof
This is the cone of Laplace's method: at every `s`, `‖θ(s)‖ − 2 Re θ(s)` is at most the constant `12 exp(−100 T)`. The proof splits on how far `π(s)` is from the maximal compact subgroups, measured by its noncompact parts. Far from them, `θ` itself is at most `exp(−100 T)`, since `h` is large against `T` (8.1.217). Near them, localization (8.1.43) moves `s` to a point `s′` with the same value at which `π(s′)` is close to the identity, and there the near-identity estimate (8.1.223) gives the cone. The threshold `ρ = 10⁻¹³ / T` is exactly the value the bound away from them asks for, and small enough for localization and the estimate near the identity. Its user is the cone with a decaying error (8.1.227).

## Not opened
- The proofs of localization (8.1.43), of the estimate near the identity (8.1.223) and of the bound away from the maximal compact subgroup (8.1.217).
- The discrete series coefficients, the lowest `K`-types and steep parameters, beyond the words above.
