This reading says what the Lean text states and how its proof runs; it does not say the proof is correct. The statement is at lines 212 to 228 of its file; file names without a folder are in `src/New/Reduction/Zeros/`.

## What it rests on

Standing assumptions, from the file's `variable` line (line 36): `d` is a prime, `q` is a natural number, `q ≠ 0`.

Three definitions, all in `PrimeError.lean`.

The weight `lambdaKResidueClass d q` (line 45).

In the repository's words (src/New/Reduction/Zeros/PrimeError.lean, lines 43-44): "The weight `λ(n) = Λ(n) (1 - χ_K(n))` for `n ≡ 1` mod `q`, and `0` for other `n`. Here `Λ` is the von Mangoldt function and `χ_K = chiK d` is the Legendre symbol `(·/d)`."

So a prime power `n ≡ 1` mod `q` has weight `2 Λ(n)` when `n` is a non-residue mod `d`, weight `Λ(n)` when `d` divides `n`, and weight `0` when `n` is a residue.

The function `G_q = logDerivMean d q` (line 56).

In the repository's words (src/New/Reduction/Zeros/PrimeError.lean, lines 54-55): "For odd `d` prime to `q` and `re s > 1` it is `∑ λ(n) n ^ (-s) - s / (φ(q) (s - 1))`."

The remainder `primeRemainder d q` (line 65): `R_q(x) = ∑_{n ≤ x} λ(n) (1/n - 1/x) - log x / φ(q) - c_q`, with `c_q = re G_q(1)`.

Four results proved before this one.

1. The transform of the remainder, `integral_primeRemainder` (`PrimeError.lean`, line 293).

In the repository's words (src/New/Reduction/Zeros/PrimeError.lean, lines 291-292): "For an odd prime `d` coprime to `q ≥ 1` and `re s > 2`, the Laplace transform of `v ↦ R_q(e ^ v)` at `s - 1` is `(G_q(s) / s - re G_q(1)) / (s - 1)`."

2. `G_q(1)` is real for odd `d` prime to `q`, `ofReal_re_logDerivMean_one` (`PrimeError.lean`, line 335). So `re G_q(1)` in result 1 is `G_q(1)`.

3. The remainder varies slowly, `abs_primeRemainder_exp_sub_le` (this file, line 137). It rests on Chebyshev's bound `∑_{n ≤ z} Λ(n) ≤ 6 z` (line 39).

In the repository's words (lines 134-136): "Let `d` be a prime and `q ≠ 0`. In the variable `v = log y` the remainder `R_q = primeRemainder d q` is Lipschitz: `|R_q(e^v) - R_q(e^u)| ≤ 26 (v - u)` for `0 ≤ u ≤ v ≤ u + 1`."

4. `G_q(s) / s` is under control just to the left of the line `re s = 1`, `eventually_norm_logDerivMean_div_le` (this file, line 178). It rests on a zero-free region for each of the finitely many `L`-functions, `eventually_norm_logDeriv_entireL_le` (`src/Lib/Analytic/PrimeNumberTheorem/ZeroFreeRegion.lean`, line 196).

In the repository's words (lines 176-177): "For all large `l` the function `G_q(s) / s` is holomorphic and of norm at most `l²⁶` on `re s ≥ 1 - l⁻²⁶`, `|s| ≤ e^l`."

One general tool, a Tauberian theorem, `eventually_abs_le_inv_pow_of_transform` (`src/Lib/Analytic/PrimeNumberTheorem/Tauberian.lean`, line 319).

In the repository's words (src/Lib/Analytic/PrimeNumberTheorem/Tauberian.lean, lines 315-318): "**Tauberian theorem.** Let `R` be measurable and Lipschitz on `v ≥ 0` (it suffices to test steps of length at most `1`), with transform `∫₀^∞ R(v) e^{(1 - s) v} dv = (F s - F 1) / (s - 1)` in `re s > 2`. Suppose that for all large `l` the function `F` is holomorphic and at most `l ^ A` on `re s ≥ 1 - l ^ (-A)`, `|s| ≤ e ^ l`. Then `|R(u)| ≤ u ^ (-B)` for every `B` and all large `u`."

## What it states

Let `d` be an odd prime and `q ≥ 1` prime to `d`. For every natural number `B` there is `y₀` such that `|R_q(y)| ≤ (log y) ^ (-B)` for all `y ≥ y₀`.

In the Lean text (lines 217 and 218) the hypotheses are `d ≠ 2` and `q.Coprime d`, and the conclusion is `∀ᶠ y in atTop, |primeRemainder d q y| ≤ 1 / y.log ^ B`. The order of the quantifiers is `B` first, then "for all large `y`", so the threshold `y₀` may depend on `B`, `d` and `q`. The repository's comment (lines 212-216) calls this the prime number theorem in the class `1` mod `q` with the weights `λ`, and adds that it also follows from the Siegel–Walfisz theorem.

## How the Lean proof goes

The proof is three steps, because everything hard is in the results above. It is one application of the Tauberian theorem, to `R(v) = R_q(e ^ v)` and `F(s) = G_q(s) / s` (line 220), with `A = 26`.

1. The transform has the required shape (lines 221 to 223). By result 1 the transform of `v ↦ R_q(e ^ v)` is `(G_q(s) / s - re G_q(1)) / (s - 1)` for `re s > 2`. By result 2, `re G_q(1) = G_q(1) = F(1)`. So the transform is `(F(s) - F(1)) / (s - 1)`, the form the Tauberian theorem asks for.

2. The four hypotheses of the Tauberian theorem are supplied (lines 224 to 226). `R` is measurable; the Lean text proves this by a general tactic after unfolding the definitions of the remainder and its partial sums (line 225) and does not spell out the reason. `R` is Lipschitz with constant `26`, which is result 3. The transform identity is step 1. The bound on `F` near the line `re s = 1` is result 4. The conclusion is `|R_q(e ^ v)| ≤ v ^ (-B)` for all large `v`.

3. Change of variable (lines 227 and 228). Put `v = log y`. Since `log y → ∞`, and `e ^ (log y) = y` for `y > 0`, the bound becomes `|R_q(y)| ≤ (log y) ^ (-B)` for all large `y`.

## What the Lean text adds to the comment

Why the constant is `c_q = re G_q(1)`. The Tauberian theorem needs the transform in the form `(F(s) - F(1)) / (s - 1)`, which has no pole at `s = 1`. Our reading, not stated in the Lean text: the constant subtracted in `R_q` is what removes that pole. What the text does show is that result 2 identifies the constant with `F(1)` (line 223). The next theorem in the file, `tendsto_primeRemainder` (line 233), reads this the other way round: `c_q` is the limit of `∑_{n ≤ y} λ(n) (1/n - 1/y) - log y / φ(q)`.

Where the arithmetic enters. Only through result 4: a region `re s ≥ 1 - l ^ (-25)`, `|s| ≤ e ^ l` free of zeros of each `L(s, ψ)` and each `L(s, ψ·(·/d))` (with the pole of a principal one removed), with the bound `2 l ^ 25` for the logarithmic derivative there. The exponent `26` in place of `25` absorbs the constant `8 N + 2`, where `N` is the number of characters (lines 193 and 207 to 210; the repository's remark at lines 182-183 says it absorbs the constants).

How much is saved. Every power of `log y`. Our reading, not stated in the Lean text: no more than that, since the region in result 4 narrows as `l` grows, so this proof gives no power of `y`. Compare the hypothesis of the one-sided criterion in `Criterion.lean` (line 40), which is a bound `R_q(x) ≤ x ^ (β - 1)` from above only, with `β > 1/2`. For `β < 1` that is a power of `x`, far more than this theorem gives.

Why the count is smoothed. The sum is `∑ λ(n) (1/n - 1/y)`, not `∑_{n ≤ y} λ(n)`. The smoothing makes `R_q` an integral of the unsmoothed error, `R_q(y) = ∫₁^y 𝓔_q(t) t⁻² dt - c_q` for `y ≥ 1` (this file, line 80), and so slowly varying, which is result 3.

Not opened: the proofs of results 1, 2 and 4 and of the Tauberian theorem (their statements and comments were read); the Mathlib definitions `residueClass`, `logDeriv` and `DirichletCharacter`; the definitions `chiK`, `entireL` and `quadTwist` in the repository's library files.