This reading says what the Lean text states and how its proof runs; it does not say the proof is correct. The statement is at lines 37 to 42.

## What it rests on

The remainder `primeRemainder d q x`, written `R_q(x)` (`src/New/Reduction/Zeros/PrimeError.lean`). The criterion's header gives its weight: `λ(n) = Λ(n) (1 - (n/d))` for `n ≡ 1` mod `q`, and `0` otherwise (`src/New/Reduction/Zeros/Criterion.lean` lines 13-14).

In the repository's words (src/New/Reduction/Zeros/PrimeError.lean, lines 60-62): "The remainder `R_q(x) = ∑_{n ≤ x} λ(n) (1/n - 1/x) - log x / φ(q) - c_q`, with `λ = lambdaKResidueClass d q` and `c_q = re G_q(1)`, `G_q = logDerivMean d q`; see `primeRemainder_eq_sum_posPart`."

The entire L-function `entireL χ` (`src/Lib/General/NumberTheory/ImaginaryQuadraticField.lean`).

In the repository's words (src/Lib/General/NumberTheory/ImaginaryQuadraticField.lean, lines 67-68): "The entire function equal to L(s, χ) if χ is not principal, and to the continuation of (s − 1)L(s, χ) if χ is principal."

The twist `quadTwist χ d` (same file).

In the repository's words (src/Lib/General/NumberTheory/ImaginaryQuadraticField.lean, lines 62-63): "The product of `χ`, a character modulo `N`, and the Legendre symbol `(·/d)`, as a character modulo `N * d`."

The property `IsPolar E r` (`src/Lib/Analytic/EntireLFunction.lean`).

In the repository's words (src/Lib/Analytic/EntireLFunction.lean, lines 72-75): "`E` is measurable, `|E v| ≤ C e^v` for all `v ≥ 0`, and its transform `∫₀^∞ E(v) e^{(1-s)v} dv` continues from `re s > 2` to a meromorphic function on `ℂ` whose poles in `re s > 0` are at most simple; for `re ρ > 0`, `r ρ` is the residue at `ρ`, and `0` where there is no pole."

Where the transform of the remainder has its poles: `isPolar_primeRemainder` (`src/New/Reduction/Zeros/PrimeError.lean`, statement read, proof not opened). It holds for a prime `d ≡ 7` mod `8` prime to `q`, with `E(v) = R_q(e ^ v)`.

In the repository's words (src/New/Reduction/Zeros/PrimeError.lean, lines 410-413): "The residue at `s ≠ 1` is `∑_ψ (ord_s E_ψ - ord_s E_{ψ χ_K}) / (φ(q) s (1 - s))`, summed over the characters `ψ` mod `q`, where `quadTwist ψ d = ψ χ_K` and `E_χ = entireL χ` is `L(s, χ)`, times `s - 1` if `χ` is principal."

So zeros of the plain L-functions add to the residue's numerator and zeros of the twisted ones subtract from it. In the proof of `integral_primeRemainder` (src/New/Reduction/Zeros/PrimeError.lean, lines 323-326) the `1/n` part of the weight gives the series divided by `s - 1` and the `1/x` part gives it divided by `s`, so their difference carries `1 / (s (s - 1))`; that proof is about the transform, for `re s > 2`. Our reading, the residue step not opened: this is where the residue's factor `1 / (s (1 - s))` comes from.

Landau's lemma: `IsPolar.landau` (`src/Lib/Analytic/Landau.lean`, statement read, proof not opened).

In the repository's words (src/Lib/Analytic/Landau.lean, lines 215-216): "Let `β > 0`. If `E(v) ≤ e^{(β-1)v}` for all large `v` and the residues at real points right of `β` have real part `≥ 0`, then there is no pole in `re s > β`, that is, `r ρ = 0`."

The choice of the prime: `exists_entireL_quadTwist_ne_zero` (`src/Lib/Analytic/QuadraticTwist.lean`, statement read, proof not opened).

In the repository's words (src/Lib/Analytic/QuadraticTwist.lean, lines 789-791): "Let `β > 1/2`, `H` real and `a` an invertible class mod `N` all of whose primes are `≡ 7 mod 8` and prime to `N`. For some prime `d` of the class no `L(s, ξ (·/d))`, `ξ` mod `N`, vanishes in `β ≤ re s`, `|im s| ≤ H`."

No zeros at the edge: `entireL_ne_zero` (`src/Lib/Analytic/EntireLFunction.lean`).

In the repository's words (src/Lib/Analytic/EntireLFunction.lean, line 130): "`entireL χ` has no zero in `re s ≥ 1`."

`analyticOrderNatAt_entireL_eq_zero_iff` (same file, line 172) has no doc-string. Its statement says the order of `entireL χ` at `s` is `0` exactly when `entireL χ s ≠ 0`.

## What it states

Let `q₀` be a positive multiple of `8`, let `d₀ ≡ 7` mod `8` be prime to `q₀`, and let `β > 1/2`. The hypothesis says that for every prime `d ≡ d₀` mod `q₀`, there is an `x₀` such that `R_{q₀}(x) ≤ x ^ (β - 1)` for all `x ≥ x₀` (lines 39-40). It is a one-sided bound: nothing bounds `R` from below. The conclusion says that for every character `ψ` mod `q₀` and every `ρ ≠ 1` with `re ρ > β`, `L(ρ, ψ) ≠ 0` (lines 41-42). The order is: the bound for every prime of the class first, and then every `ψ` and `ρ`. The proof uses one prime, chosen after `ρ`.

## How the Lean proof goes

1. Pick a clean prime (lines 52-55). Apply the choice of the prime with `H = |im ρ|`. This gives a prime `d ≡ d₀` such that no twisted `L(s, χ (·/d))`, `χ` mod `q₀`, vanishes in the closed box `β ≤ re s`, `|im s| ≤ |im ρ|`. Lines 47-51 check that every prime of the class is `≡ 7` mod `8` and prime to `q₀`.
2. The residue in the box (lines 57-64). Let `n(s)` be the sum over `χ` mod `q₀` of the order of `entireL χ` at `s`. In the box the twisted orders are `0`, so for `β < re s` and `|im s| ≤ |im ρ|` the residue is `r(s) = n(s) / φ(q₀) / (s (1 - s))`. The terms that could be negative are gone.
3. Non-negative on the real axis (lines 65-74). Take a real `x > β`. If `x ≤ 1`, then `x (1 - x) ≥ 0` and `n(x) ≥ 0`, so `r(x) ≥ 0`; at `x = 1` the quotient is `0` by Lean's division. If `x ≥ 1`, there are no zeros, so `n(x) = 0`. In both cases `re r(x) ≥ 0`.
4. Change of variable (lines 75-77). `R(x) ≤ x ^ (β - 1)` for large `x` becomes `R(e ^ v) ≤ e ^ ((β - 1) v)` for large `v`.
5. Landau (line 78). With `β > 0`, Landau's lemma gives `r(ρ) = 0`.
6. Read the residue back (lines 79-84). `ρ ≠ 0`, since `re ρ > β > 0`, and `ρ ≠ 1`, and `φ(q₀) ≠ 0` (line 82). So `n(ρ) / φ(q₀) / (ρ (1 - ρ)) = 0` forces `n(ρ) = 0`. A sum of natural numbers is `0` only if every term is, so `entireL ψ ρ ≠ 0`.
7. Back to `L` (lines 86-91). If `ψ` is principal, `entireL ψ ρ = (ρ - 1) L(ρ, ψ)`, so `L(ρ, ψ) ≠ 0`. Otherwise the two are equal.

## What the Lean text adds to the comment

The doc-string (lines 31-36) states the theorem in full, and the proof's opening comment (lines 43-46) sketches the residue's shape and the appeal to Landau's lemma. What the Lean text adds is why the sign at real points holds, and that real zeros need no hypothesis of their own.

Our reading of why a one-sided bound is enough: Landau's lemma needs only an upper bound and a sign at real points, and here the sign comes from the shape of the residue, not from any hypothesis on zeros. `n(s)` counts zeros, so it is `≥ 0`. `s (1 - s) ≥ 0` on the real segment `(0, 1]`. The only source of negative residues, the twisted zeros, is cleared out of the box by the choice of `d`. A real zero in `(β, 1)` would give a positive residue, which the sign condition allows, and Landau still forces the residue to be `0`. So real zeros are excluded too, with no separate hypothesis on them. The file's header (lines 22-24) draws the same contrast with the literature, where a one-sided bound gives a zero-free half-plane only if there are no real zeros.

Not opened: the proofs of `IsPolar.landau` and `exists_entireL_quadTwist_ne_zero`, and the residue step of `isPolar_primeRemainder` (`tendsto_logDerivMean_residue`, PrimeError.lean line 441; the rest of that proof, lines 419-441, was read: it takes the transform as `(G_q(s) / s - c) / (s - 1)`). The last one's doc-string says its proof plays a bound on bad primes against the divergence of `∑ log p / p` over the class, without the prime number theorem for progressions; that is not checked here.