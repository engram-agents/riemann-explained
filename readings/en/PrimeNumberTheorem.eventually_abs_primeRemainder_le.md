This reading says what the Lean text states and how its proof runs; it does not say the proof is correct.

## What it rests on

- Standing assumptions: `d` is a prime and `q ≥ 1`; `R_q(x) = Σ_{n ≤ x} λ(n) (1/n − 1/x) − log x / φ(q) − c_q`, with `λ(n) = Λ(n) (1 − (n/d))` for `n ≡ 1` mod `q` and `0` otherwise, `Λ` the von Mangoldt function, `c_q = Re G_q(1)`, and `φ(q) G_q` the logarithmic derivative of `∏_ψ E_{ψ (·/d)} / E_ψ`, over the characters `ψ` mod `q`, less `1`; `E_ψ` is `L(s, ψ)`, times `s − 1` for principal `ψ`, and `ψ (·/d)` is `ψ` times the Legendre symbol `χ_K = (·/d)`.
- The transform of the remainder: for `d` odd, `q` prime to `d` and `Re s > 2`, the Laplace transform of `v ↦ R_q(e^v)` at `s - 1` is `(G_q(s)/s - c_q)/(s - 1)`.
- The value at 1 is real: `G_q(1)` is real, so the constant `c_q` is `G_q(1)` itself.
- The remainder is Lipschitz in log y: `|R_q(e^v) - R_q(e^u)| ≤ 26 (v - u)` for `0 ≤ u ≤ v ≤ u + 1`.
- The mean logarithmic derivative over s, near Re s = 1: for all large `l`, at every `s` with `Re s ≥ 1 - l^{-26}` and `|s| ≤ e^l`, `G_q(s)/s` is complex differentiable and `|G_q(s)/s| ≤ l^{26}`.
- A Tauberian theorem from the repository's library: a function that is Lipschitz on `v ≥ 0`, whose transform has this shape, the function `F` in it being complex differentiable at every point of a region just left of the line `Re s = 1`, with such a bound there, decays faster than every power of `1/v`.

The repository's comment says: "**Tauberian theorem.** Let `R` be measurable and Lipschitz on `v ≥ 0` (it suffices to test steps of length at most `1`), with transform `∫₀^∞ R(v) e^{(1 - s) v} dv = (F s - F 1) / (s - 1)` in `re s > 2`. Suppose that for all large `l` the function `F` is holomorphic and at most `l ^ A` on `re s ≥ 1 - l ^ (-A)`, `|s| ≤ e ^ l`. Then `|R(u)| ≤ u ^ (-B)` for every `B` and all large `u`."

## What it states

Let `d` be an odd prime and `q ≥ 1` prime to `d`. For every natural number `B` there is `y₀` such that `|R_q(y)| ≤ (log y)^{-B}` for all `y ≥ y₀`.

The order of the quantifiers is `B` first, then "for all large `y`", so the threshold `y₀` may depend on `B`, `d` and `q`. In classical terms this is the prime number theorem for the primes `≡ 1` mod `q`, counted with the weights `λ`, with an error smaller than every power of `log y`. The repository's comment adds that it also follows from the Siegel–Walfisz theorem.

## How the Lean proof goes

The proof is three steps, because everything hard is in the results above. It is one application of the Tauberian theorem, to `R(v) = R_q(e^v)` and `F(s) = G_q(s)/s`, with the exponent `A = 26`.

1. The transform has the required shape. By the transform of the remainder it is `(G_q(s)/s - c_q)/(s - 1)` for `Re s > 2`. Since the value at 1 is real, `c_q = G_q(1) = F(1)`. So the transform is `(F(s) - F(1))/(s - 1)`, the form the Tauberian theorem asks for.

2. The hypotheses of the Tauberian theorem are supplied. `R` is measurable; the Lean text gets this from a general tactic after unfolding the definitions, and does not spell out the reason. `R` is Lipschitz with constant `26`. The transform identity is step 1. That `F` is complex differentiable at every point of the region and has this bound near the line `Re s = 1` is the result on the mean logarithmic derivative over s. The conclusion is `|R_q(e^v)| ≤ v^{-B}` for all large `v`.

3. Change of variable. Put `v = log y`. Since `log y → ∞`, and `e^{log y} = y` for `y > 0`, the bound becomes `|R_q(y)| ≤ (log y)^{-B}` for all large `y`.

## What the Lean text adds to the comment

Holomorphic or differentiable. The repository's comment says that `F` is holomorphic on the region. The Lean statement asks for less: for all large `l`, that `F` is complex differentiable at every point of the region.

Why the constant is `c_q`. The Tauberian theorem needs the transform in the form `(F(s) - F(1))/(s - 1)`, which has no pole at `s = 1`. Our reading, not stated in the Lean text: the constant subtracted in `R_q` is exactly what removes that pole. What the text does show is that `c_q` equals `F(1)`. The next result in the file, that the remainder tends to 0, reads this the other way round: `c_q` is the limit of `∑_{n ≤ y} λ(n) (1/n - 1/y) - (log y)/φ(q)`.

Where the arithmetic enters. Only through the bound near the line `Re s = 1`: a region `Re s ≥ 1 - l^{-25}`, `|s| ≤ e^l` free of zeros of each `E_ψ` and of each twisted `E_{ψ χ_K}`, with the bound `2 l^{25}` for the logarithmic derivative there. The exponent `26` in place of `25` absorbs a constant depending on the number of characters mod `q`.

How much is saved. Every power of `log y`. Our reading, not stated in the Lean text: no more than that, since the zero-free region narrows as `l` grows, so this proof gives no power of `y`. Compare the hypothesis of the one-sided criterion, a bound `R_q(x) ≤ x^{β - 1}` from above only, with `β > 1/2`. For `β < 1` that is a power of `x`, far more than this theorem gives. Our reading, not stated in the Lean text: the criterion asks for a power saving, the kind that corresponds to a zero-free half-plane `Re s > β` (the generalized Riemann hypothesis is the case of every `β > 1/2`), and this theorem supplies the saving that is proved without any such hypothesis.

Why the count is smoothed. The sum is `∑ λ(n) (1/n - 1/y)`, not `∑_{n ≤ y} λ(n)`. The smoothing makes `R_q` an integral of the unsmoothed count error, `R_q(y) = ∫_1^y ℰ_q(t) t^{-2} dt - c_q` for `y ≥ 1`, and so Lipschitz in `log y`, which the Tauberian theorem needs.

## Sources

- This statement: `New.eventually_abs_primeRemainder_le` (src/New/Reduction/Zeros/PrimeNumberTheorem.lean line 217)
- The transform of the remainder: `New.integral_primeRemainder` (src/New/Reduction/Zeros/PrimeError.lean line 293)
- The value at 1 is real: `New.ofReal_re_logDerivMean_one` (src/New/Reduction/Zeros/PrimeError.lean line 335)
- The remainder is Lipschitz in log y: `New.abs_primeRemainder_exp_sub_le` (src/New/Reduction/Zeros/PrimeNumberTheorem.lean line 137)
- The mean logarithmic derivative over s, near Re s = 1: `New.eventually_norm_logDerivMean_div_le` (src/New/Reduction/Zeros/PrimeNumberTheorem.lean line 178)
- A Tauberian theorem from the repository's library: `eventually_abs_le_inv_pow_of_transform` (src/Lib/Analytic/PrimeNumberTheorem/Tauberian.lean line 319)
- The zero-free region behind the bound: `eventually_norm_logDeriv_entireL_le` (src/Lib/Analytic/PrimeNumberTheorem/ZeroFreeRegion.lean line 196)
- The remainder tends to 0: `New.tendsto_primeRemainder` (src/New/Reduction/Zeros/PrimeNumberTheorem.lean line 233)
- The remainder as an integral of the count error: `New.primeRemainder_eq_integral_countError_sub` (src/New/Reduction/Zeros/PrimeNumberTheorem.lean line 80)
- One-sided criterion: `New.LFunction_ne_zero_of_primeRemainder_le` (src/New/Reduction/Zeros/Criterion.lean line 37)
- Count error: `New.countError` (src/New/Reduction/Zeros/PrimeNumberTheorem.lean line 48)
- The mean logarithmic derivative: `New.logDerivMean` (src/New/Reduction/Zeros/PrimeError.lean line 56)
- Quotation 1: src/Lib/Analytic/PrimeNumberTheorem/Tauberian.lean lines 315-318
- Not opened: the proofs of the transform of the remainder, of the value at 1 being real, of the bound near the line Re s = 1 and of the Tauberian theorem (their statements and comments were read).
- Not opened: Mathlib's definitions of the residue-class weight, the logarithmic derivative and Dirichlet characters; the repository's library definitions of the Legendre character, the L-function with its pole removed and the quadratic twist.
