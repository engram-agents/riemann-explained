## What this proof uses
- Standing assumptions: finite index sets `n`, `m` and `X`, with `n` and `m` nonempty; signs `ε` on `n`, `η` on `m`, and the unitary groups `U(ε)`, `U(η)`; doubled Harish-Chandra parameters `l` for `U(ε)`, `k` for `U(η)`; a group `S` with a topology, Borel sets and measurable multiplication; a homomorphism `π : S → U(ε) × U(η)`, `π(s) = (g, g′)`; a function `φ` on `S`. {lean New.DiscreteSeries.IsLaplaceDatum}
- The hypotheses (8.1.6): `(π, φ)` is a Laplace datum for a real `B ≥ 1` and placements of `X` in `n` and `m`; `s ↦ g` is a proper map and `s ↦ g′` is continuous; `ν` is a right invariant measure on `S`, finite on compact sets. {lean New.DiscreteSeries.IsLaplaceDatum}
- The size hypotheses, for numbers `L`, `h` and a real `β`, with `q = (|n| + |m|)²`: `l` and `k` have large gap `h`; `L` bounds the absolute values of the entries of `l` and of `k`; `β ≥ 10¹²` and `|n| + |m| + L ≤ β`; `h ≥ 10³⁰ (q log β)³`. {lean New.HCParam.HasLargeGap}
- The conclusion (8.1.232): Laplace's integrand `θ` is `ν`-integrable, and the `ν`-volume of the `s` with operator norms `‖g‖ ≤ β + 1` and `‖g′‖ ≤ β + 1` is at most `β^(20 q)` times `|∫ θ dν|`. {lean New.DiscreteSeries.IsLaplaceDatum.laplace_method}
- Laplace's integrand (8.1.5): `θ(s) = c_l(g) · conj(c_k(g′)) · exp(−φ(s))`, with `c_l`, `c_k` the discrete series coefficients of `l` and `k`. {lean New.HCParam.laplaceIntegrand} {lean New.HCParam.dsCoeff}
- A Laplace datum (8.1.6, 8.1.2): `l` is steep for `B`; `φ(s)` is the difference of the phases `tr(μ Y) − tr(μ′ Y′)` at `(Y, Y′) = π(s) − 1`, with `μ`, `μ′` the weights of the lowest `K`-types, and `φ` is additive and purely imaginary; the traces of `Y`, `Y′` agree; `μ′` is as on the next line; and the image of `π` contains a diagonal copy of `U(X)`. {lean New.DiscreteSeries.IsLaplaceDatum} {lean New.HCParam.phase}
- Its conditions on `μ′`: on the copy of `X` in `m` the sign `η` is `+1` and `μ′` is `0`; `μ′ ≥ 0` everywhere; and `μ′ ≤ 3B` at every index whose sign differs from that of some other index. {lean New.DiscreteSeries.IsLaplaceDatum}
- Large gap: the entries of `l` are distinct and of the parity of `|n| − 1`, and entries of `l/2` at two indices of opposite signs differ by at least `500 |n|³ + h`; likewise for `k`, `η` and `|m|`. {lean New.HCParam.HasLargeGap}
- The block sum (8.1.219, 8.1.221): the operator norm of `g ⊕ g′` in `U(ε ⊕ η)` is the larger of `‖g‖` and `‖g′‖`; and if `s ↦ g` is proper and `s ↦ g′` continuous, then `s ↦ g ⊕ g′` is proper. {lean New.DiscreteSeries.norm_coe_sum_eq_max} {lean New.DiscreteSeries.isProperMap_sum}
- The pointwise bounds (8.1.228): under the hypotheses and with `G(s) = (2/‖g ⊕ g′‖)^(9 q)`, `‖θ(s)‖ ≤ G(s)` and `‖θ(s)‖ ≤ 2 Re θ(s) + 6 β^(−50 q) G(s)` for every `s` (there `β ≥ 3` suffices). {lean New.DiscreteSeries.IsLaplaceDatum.norm_laplaceIntegrand_le_two_mul_re_add}
- Near the identity (8.1.222): for the datum, the gaps, the bound `L` and `|n| + |m| + L ≤ β`, if `‖g ⊕ g′ − 1‖ ≤ (200 β⁵)⁻¹` then `‖θ(s)‖ ≥ 1/4`. {lean New.DiscreteSeries.IsLaplaceDatum.one_div_four_le_norm_laplaceIntegrand}
- Decay: for a proper homomorphism `J` from `S` to a unitary group of size `r ≥ 1`, `ν` as above, a whole number `w > 8 r²` and any `y` in that group (the proof takes `y = 1`), `s ↦ (2/‖J(s) y‖)^w` is `ν`-integrable with integral at most `16^w` times the volume of `{‖J(s) − 1‖ ≤ 1}`. {lean New.DiscreteSeries.integral_decay_le}
- Finite balls: for such a proper `J`, every ball `{‖J(s) − 1‖ ≤ R}` has finite volume. {lean New.DiscreteSeries.measure_ball_ne_top_of_isProperMap}
- Two radii (8.1.231): for `J` into a unitary group of size `r` and `β ≥ 10¹²`, the volume of `{‖J(s)‖ ≤ β + 1}` is at most `β^(16 r²)` times that of `{‖J(s) − 1‖ ≤ (200 β⁵)⁻¹}`. {lean New.DiscreteSeries.measure_large_ball_le_pow_mul_small_ball}
- Integrating the bound (8.1.229): if `f` and `G` are integrable, `‖f‖ ≤ 2 Re f + C G` everywhere for a real `C`, and `‖f‖ ≥ 1/4` on `A`, then `ν(A)/4 ≤ 2 |∫ f| + C ∫ G`. {lean New.DiscreteSeries.measureReal_div_four_le}
- Near 1 is not large (8.1.230): a nonempty square matrix `A` with `‖A − 1‖ ≤ 1` has `‖A‖ ≤ R + 1` for every real `R ≥ 1`. {lean New.DiscreteSeries.norm_le_add_one_of_norm_sub_one_le}
- The closing inequality (8.1.214): for `β ≥ 16`, a whole number `q ≥ 1` and reals `V`, `W`, `I` with `V, I ≥ 0`, if `V ≤ β^(16 q) W` and `W/4 ≤ 2 I + 6 β^(−50 q) 16^(9 q) V`, then `V ≤ β^(20 q) I`. {lean New.DiscreteSeries.le_pow_mul_of_le}

## Proof
1. Let `J(s) = g ⊕ g′`, the block sum in `U(ε ⊕ η)`, of size `|n| + |m|`; it is proper (8.1.221). Let `G(s) = (2/‖J(s)‖)^(9 q)`. {lean lines 505-512}
2. Pointwise, `‖θ‖ ≤ G` and `‖θ‖ ≤ 2 Re θ + 6 β^(−50 q) G` (8.1.228). {lean lines 513-515}
3. As `9 q > 8 (|n| + |m|)²`, the decay bound makes `G` integrable, with `∫ G` at most `16^(9 q)` times the volume of the unit ball `{‖J − 1‖ ≤ 1}`; `θ` is continuous and dominated by `G`, so it is integrable. {lean lines 516-525}
4. The large ball `{‖J‖ ≤ β + 1}` has volume at most `β^(16 q)` times that of the small ball `{‖J − 1‖ ≤ (200 β⁵)⁻¹}` (8.1.231); the small ball has finite volume as `J` is proper, so the large one does too. {lean lines 526-534}
5. On the small ball `‖θ‖ ≥ 1/4` (8.1.222), so integrating step 2 (8.1.229), with the unit ball inside the large one (8.1.230), gives: small volume over `4` is at most `2 |∫ θ|` plus `6 β^(−50 q) 16^(9 q)` times the large volume. {lean lines 535-540}
6. Steps 4 and 5 give: the large volume is at most `β^(20 q) |∫ θ|` (8.1.214); and the set of the conclusion is the large ball, as `‖J(s)‖` is the larger of `‖g‖`, `‖g′‖` (8.1.219). {lean lines 541-544}

## About this proof
This is Laplace's method in the form the periods need: the part of `S` where both components have norm at most `β + 1` has volume at most `β^(20 q)` times the absolute value of `∫ θ`. Near the identity the integrand has norm at least `1/4`; away from it, it decays like `(2/‖J‖)^(9 q)` and has real part at least half its norm, up to an error `β^(−50 q)` times the decay. Integrating, the small ball near the identity is controlled by `|∫ θ|` plus a tiny multiple of the large ball, and a covering compares the large ball with the small one; the error term then costs at most half of the large volume. Its user is the bound for the group of a stationary position (8.1.252).

## Not opened
- The proofs of the pointwise bounds (8.1.228), of the bound near the identity (8.1.222), of the decay bound and of the covering (8.1.231).
- The discrete series coefficients, the lowest `K`-types and steep parameters, beyond the words above.
