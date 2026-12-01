## What this proof uses
- Standing assumptions: finite index sets `n`, `m` and `X`, with `n` and `m` nonempty; signs `ε` on `n`, `η` on `m`, and the unitary groups `U(ε)`, `U(η)`; doubled Harish-Chandra parameters `l` for `U(ε)`, `k` for `U(η)`; a group `S`; a homomorphism `π : S → U(ε) × U(η)`, `π(s) = (g, g′)`; a function `φ` on `S`. {lean New.DiscreteSeries.IsLaplaceDatum}
- The hypotheses (8.1.6): `(π, φ)` is a Laplace datum for a real `B` and placements of `X` in `n` and `m`, and `B ≥ 1`. {lean New.DiscreteSeries.IsLaplaceDatum}
- The size hypotheses, for whole numbers `L`, `h` and a real `β`, with `q = (|n| + |m|)²`: `l` and `k` have large gap `h`; `L` bounds the absolute values of the entries of `l` and of `k`; `|n| + |m| + L ≤ β` and `log β ≥ 1`; `h ≥ 10³⁰ (q log β)³`. {lean New.HCParam.HasLargeGap}
- The conclusion (8.1.227): for every `s`, with `θ` Laplace's integrand (next line) and `g ⊕ g′` the block sum in `U(ε ⊕ η)` and the operator norm, `‖θ(s)‖ ≤ 2 Re θ(s) + 6 β^(−50 q) (2/‖g ⊕ g′‖)^(9 q)`. {lean New.DiscreteSeries.IsLaplaceDatum.norm_laplaceIntegrand_le_two_mul_re_add_mul_pow}
- Laplace's integrand (8.1.5): `θ(s) = c_l(g) · conj(c_k(g′)) · exp(−φ(s))`, with `c_l`, `c_k` the discrete series coefficients of `l` and `k`. {lean New.HCParam.laplaceIntegrand} {lean New.HCParam.dsCoeff}
- A Laplace datum (8.1.6, 8.1.2): `l` is steep for `B`; `φ(s)` is the difference of the phases `tr(μ Y) − tr(μ′ Y′)` at `(Y, Y′) = π(s) − 1`, with `μ`, `μ′` the weights of the lowest `K`-types (`K` maximal compact), and `φ` is additive and purely imaginary; the traces of `Y`, `Y′` agree; `μ′` is as on the next line; and the image of `π` contains a diagonal copy of `U(X)`. {lean New.DiscreteSeries.IsLaplaceDatum} {lean New.HCParam.phase}
- Its conditions on `μ′`: on the copy of `X` in `m` the sign `η` is `+1` and `μ′` is `0`; `μ′ ≥ 0` everywhere; and `μ′ ≤ 3B` at every index whose sign differs from that of some other index. {lean New.DiscreteSeries.IsLaplaceDatum}
- Large gap: the entries of `l` are distinct and of the parity of `|n| − 1`, and entries of `l/2` at two indices of opposite signs differ by at least `500 |n|³ + h`; likewise for `k`, `η` and `|m|`. {lean New.HCParam.HasLargeGap}
- The cone (8.1.224): for a Laplace datum with `B ≥ 1`, large gaps `h`, the bound `L`, `|n| + |m| + L ≤ β`, `log β ≥ 1`, `T = q log β` and `h ≥ 10³⁰ T³`, `‖θ(s)‖ ≤ 2 Re θ(s) + 12 exp(−100 T)` for every `s`. {lean New.DiscreteSeries.IsLaplaceDatum.norm_laplaceIntegrand_le_mul_re_add}
- Decay (8.1.225): for a Laplace datum, large gaps `h` and a whole number `w ≤ h`, `‖θ(s)‖ ≤ (2/‖g ⊕ g′‖)^w` for every `s`. {lean New.DiscreteSeries.IsLaplaceDatum.norm_laplaceIntegrand_le_pow}
- The geometric mean (8.1.226): for a complex `z` and reals `E, G ≥ 0`, if `‖z‖ ≤ 2 Re z + 12 E²` and `‖z‖ ≤ G²`, then `‖z‖ ≤ 2 Re z + 6 E G`. {lean New.DiscreteSeries.norm_le_two_mul_re_add_mul}
- The gap from the size (8.1.215): for whole numbers `q ≥ 1` and `h`, and a real `u ≥ 1`, `h ≥ 10³⁰ (q u)³` gives `h ≥ 18 q`. {lean New.DiscreteSeries.eighteen_mul_le_of_mul_pow_three_le}

## Proof
1. As `n` is nonempty, `q ≥ 1`; with `u = log β ≥ 1`, the size of `h` gives `h ≥ 18 q` (8.1.215). {lean lines 399-403}
2. As `β ≥ |n| + |m| + L > 0`, `exp(−100 q log β) = (β^(−50 q))²`. {lean lines 404-407}
3. The cone with `T = q log β` gives `‖θ(s)‖ ≤ 2 Re θ(s) + 12 (β^(−50 q))²` (8.1.224, step 2). {lean lines 408-411}
4. As `18 q ≤ h`, the decay at exponent `w = 18 q` gives `‖θ(s)‖ ≤ ((2/‖g ⊕ g′‖)^(9 q))²` (8.1.225). {lean lines 412-414}
5. The geometric mean with `E = β^(−50 q)` and `G = (2/‖g ⊕ g′‖)^(9 q)`, both nonnegative, turns steps 3 and 4 into the claim (8.1.226). {lean lines 415-415}

## About this proof
This is the second pointwise bound of Laplace's method: the real part of `θ` is at least half its norm, up to an error that decays like `(2/‖g ⊕ g′‖)^(9 q)`. It combines two bounds already proved: the cone, whose error `12 exp(−100 q log β) = 12 (β^(−50 q))²` is tiny but constant, and the decay `‖θ‖ ≤ ((2/‖g ⊕ g′‖)^(9 q))²`, which holds as `h ≥ 18 q`. Since `‖θ‖ − 2 Re θ` is at most both `12 E²` and `3 G²`, it is at most their geometric mean `6 E G`. Its user is the pair of pointwise bounds (8.1.228).

## Not opened
- The proofs of the cone (8.1.224) and of the decay (8.1.225).
- The discrete series coefficients, the lowest `K`-types and steep parameters, beyond the words above.
