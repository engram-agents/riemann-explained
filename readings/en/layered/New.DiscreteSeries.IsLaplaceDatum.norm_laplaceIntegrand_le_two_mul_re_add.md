## What this proof uses
- Standing assumptions: finite index sets `n`, `m` and `X`, with `n` and `m` nonempty; signs `ε` on `n`, `η` on `m`, and the unitary groups `U(ε)`, `U(η)`; doubled Harish-Chandra parameters `l` for `U(ε)`, `k` for `U(η)`; a group `S`; a homomorphism `π : S → U(ε) × U(η)`, `π(s) = (g, g′)`; a function `φ` on `S`. {lean New.DiscreteSeries.IsLaplaceDatum}
- The hypotheses (8.1.6): `(π, φ)` is a Laplace datum for a real `B ≥ 1` and placements of `X` in `n` and `m`. {lean New.DiscreteSeries.IsLaplaceDatum}
- The size hypotheses, for whole numbers `L`, `h` and a real `β`, with `q = (|n| + |m|)²`: `l` and `k` have large gap `h`; `L` bounds the absolute values of the entries of `l` and of `k`; `β ≥ 3` and `|n| + |m| + L ≤ β`; `h ≥ 10³⁰ (q log β)³`. {lean New.HCParam.HasLargeGap}
- The conclusion (8.1.228): for every `s`, with `g ⊕ g′` the block sum in `U(ε ⊕ η)` and `G(s) = (2/‖g ⊕ g′‖)^(9 q)` in the operator norm, `‖θ(s)‖ ≤ G(s)` and `‖θ(s)‖ ≤ 2 Re θ(s) + 6 β^(−50 q) G(s)`. {lean New.DiscreteSeries.IsLaplaceDatum.norm_laplaceIntegrand_le_two_mul_re_add}
- Laplace's integrand (8.1.5): `θ(s) = c_l(g) · conj(c_k(g′)) · exp(−φ(s))`, with `c_l`, `c_k` the discrete series coefficients of `l` and `k`. {lean New.HCParam.laplaceIntegrand} {lean New.HCParam.dsCoeff}
- A Laplace datum (8.1.6, 8.1.2): `l` is steep for `B`; `φ(s)` is the difference of the phases `tr(μ Y) − tr(μ′ Y′)` at `(Y, Y′) = π(s) − 1`, with `μ`, `μ′` the weights of the lowest `K`-types, and `φ` is additive and purely imaginary; the traces of `Y`, `Y′` agree; `μ′` is as on the next line; and the image of `π` contains a diagonal copy of `U(X)`. {lean New.DiscreteSeries.IsLaplaceDatum} {lean New.HCParam.phase}
- Its conditions on `μ′`: on the copy of `X` in `m` the sign `η` is `+1` and `μ′` is `0`; `μ′ ≥ 0` everywhere; and `μ′ ≤ 3B` at every index whose sign differs from that of some other index. {lean New.DiscreteSeries.IsLaplaceDatum}
- Large gap: the entries of `l` are distinct and of the parity of `|n| − 1`, and entries of `l/2` at two indices of opposite signs differ by at least `500 |n|³ + h`; likewise for `k`, `η` and `|m|`. {lean New.HCParam.HasLargeGap}
- Decay (8.1.225): for a Laplace datum, large gaps `h` and a whole number `w ≤ h`, `‖θ(s)‖ ≤ (2/‖g ⊕ g′‖)^w` for every `s`. {lean New.DiscreteSeries.IsLaplaceDatum.norm_laplaceIntegrand_le_pow}
- The cone with a decaying error (8.1.227): for a Laplace datum with `B ≥ 1`, large gaps `h`, the bound `L`, `|n| + |m| + L ≤ β`, `log β ≥ 1` and `h ≥ 10³⁰ (q log β)³`, `‖θ(s)‖ ≤ 2 Re θ(s) + 6 β^(−50 q) (2/‖g ⊕ g′‖)^(9 q)` for every `s`. {lean New.DiscreteSeries.IsLaplaceDatum.norm_laplaceIntegrand_le_two_mul_re_add_mul_pow}
- The gap from the size (8.1.215): for whole numbers `q ≥ 1` and `h`, and a real `u ≥ 1`, `h ≥ 10³⁰ (q u)³` gives `h ≥ 18 q`. {lean New.DiscreteSeries.eighteen_mul_le_of_mul_pow_three_le}

## Proof
1. `log β ≥ 1`, as `β ≥ 3` exceeds Euler's number. {lean lines 433-433}
2. With `q ≥ 1` (as `n` is nonempty) and `u = log β`, the size of `h` gives `h ≥ 18 q` (8.1.215). {lean lines 434-436}
3. So `9 q ≤ h`, and the decay at exponent `w = 9 q` gives `‖θ(s)‖ ≤ G(s)`, with `G(s) = (2/‖g ⊕ g′‖)^(9 q)` (8.1.225). {lean lines 437-437}
4. The cone with a decaying error gives `‖θ(s)‖ ≤ 2 Re θ(s) + 6 β^(−50 q) G(s)` (8.1.227). {lean lines 438-438}

## About this proof
These are the two pointwise bounds that Laplace's method integrates: the integrand `θ` decays like `(2/‖g ⊕ g′‖)^(9 q)` away from the identity, and its real part is at least half its norm, up to an error that is that decay times `6 β^(−50 q)`. The proof only checks the hypotheses of the two lemmas that carry them: `log β ≥ 1`, which follows from `β ≥ 3`, and a gap `h ≥ 18 q`, which follows from the size of `h` and is enough for the decay at exponent `9 q`. Its user is Laplace's method (8.1.232).

## Not opened
- The proofs of the decay (8.1.225) and of the cone with a decaying error (8.1.227).
- The discrete series coefficients, the lowest `K`-types and steep parameters, beyond the words above.
