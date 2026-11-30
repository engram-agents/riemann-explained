This reading says what the Lean text states and how its proof runs; it does not say the proof is correct.

## What it rests on

- Standing assumptions: those of the statement; `R_{q₀}(x) = Σ_{n ≤ x} λ(n) (1/n − 1/x) − log x / φ(q₀) − c_{q₀}`, with `λ(n) = Λ(n) (1 − (n/d))` for `n ≡ 1` mod `q₀` and `0` otherwise, `Λ` the von Mangoldt function and `c_{q₀}` the constant for which `R_{q₀}(x) → 0`; `E_χ` is `L(s, χ)`, times `s − 1` for principal `χ`, and `χ (·/d)` is `χ` times the Legendre symbol `(·/d)`.
- Poles of the remainder's transform: for a prime `d ≡ 7` mod 8 and `q` prime to `d`, the transform of `v ↦ R_q(e ^ v)` continues to a meromorphic function on the plane with at most simple poles in `Re s > 0`, and at each `s ≠ 1` with `Re s > 0` its residue is the number of zeros at `s` of the `E_ψ`, minus that of the twisted `E_{ψ (·/d)}`, counted with order and summed over the characters `ψ` mod `q`, divided by `φ(q) s (1 - s)`.
- Landau's lemma (one-sided form): for a function whose transform has such poles, if it is at most `e ^ ((β - 1) v)` for all large `v`, with `β > 0`, and the residues at real points right of `β` have real part `≥ 0`, then the transform has no pole in `Re s > β`.
- Choice of the prime: for `β > 1/2`, a height `H` and an invertible class mod `N` whose primes are all `≡ 7` mod 8 and prime to `N`, some prime `d` of the class has no `E_{χ (·/d)}`, `χ` mod `N`, vanishing in `β ≤ Re s`, `|Im s| ≤ H` (a twist is not principal, so this is `L(s, χ (·/d))` itself).
- Non-vanishing on Re s ≥ 1: no `E_χ` vanishes in `Re s ≥ 1`.

## What it states

Let `q₀` be a positive multiple of 8, let `d₀ ≡ 7` mod 8 be prime to `q₀`, and let `β > 1/2`. Suppose that for every prime `d ≡ d₀` mod `q₀` there is an `x₀` such that `R_{q₀}(x) ≤ x ^ (β - 1)` for all `x ≥ x₀`, the remainder being built from that `d`. Then `L(ρ, ψ) ≠ 0` for every character `ψ` mod `q₀` and every `ρ ≠ 1` with `Re ρ > β`.

It is a one-sided bound: nothing bounds the remainder from below. The order is: the bound for every prime of the class first, and then every `ψ` and `ρ`. The proof uses one prime, chosen after `ρ`.

## How the Lean proof goes

1. Pick a clean prime. Apply the choice of the prime with `H = |Im ρ|`. This gives a prime `d ≡ d₀` such that no twisted `E_{χ (·/d)}`, `χ` mod `q₀`, vanishes in the closed box `β ≤ Re s`, `|Im s| ≤ |Im ρ|`. The Lean text first checks that every prime of the class is `≡ 7` mod 8 and prime to `q₀`.
2. The residue in the box. Let `n(s)` be the sum over `χ` mod `q₀` of the orders of zero of `E_χ` at `s`. In the box the twisted orders are `0`, so for `β < Re s` and `|Im s| ≤ |Im ρ|` the residue is `r(s) = n(s) / (φ(q₀) s (1 - s))`. The terms that could be negative are gone.
3. Non-negative on the real axis. Take a real `x > β`. If `x ≤ 1`, then `x (1 - x) ≥ 0` and `n(x) ≥ 0`, so `r(x) ≥ 0`. If `x ≥ 1`, non-vanishing on `Re s ≥ 1` gives `n(x) = 0`. In both cases `Re r(x) ≥ 0`. At `x = 1` the formula reads `0 / 0`; the Lean text takes it as `0`, which is the residue there, since the transform has no pole at `1`.
4. Change of variable. `R_{q₀}(x) ≤ x ^ (β - 1)` for large `x` becomes `R_{q₀}(e ^ v) ≤ e ^ ((β - 1) v)` for large `v`.
5. Landau. Since `β > 0`, Landau's lemma gives `r(ρ) = 0`.
6. Read the residue back. `ρ ≠ 0`, since `Re ρ > β > 0`; `ρ ≠ 1`; and `φ(q₀) ≠ 0`. So `n(ρ) / (φ(q₀) ρ (1 - ρ)) = 0` forces `n(ρ) = 0`. A sum of orders is `0` only if every order is, so no `E_χ` vanishes at `ρ`, and in particular `E_ψ(ρ) ≠ 0`.
7. Back to `L`. If `ψ` is principal, `E_ψ(ρ) = (ρ - 1) L(ρ, ψ)`, so `L(ρ, ψ) ≠ 0`. Otherwise the two are equal.

## What the Lean text adds to the comment

The repository's comment states the theorem in full, and the proof's opening comment sketches the residue's shape and the appeal to Landau's lemma. What the Lean text adds is why the sign at real points holds, and that real zeros need no hypothesis of their own.

Where the factor `1 / (s (1 - s))` comes from. The remainder is built from two weighted sums, one with the weight `1/n` and one with `1/x`. In the proof of the transform of the remainder, the `1/n` sum gives the Dirichlet series divided by `s - 1` and the `1/x` sum gives it divided by `s`, so their difference carries `1 / (s (s - 1))`; that proof is about the transform, for `Re s > 2`. Our reading, the residue step not opened: this is where the residue's factor comes from.

Why a one-sided bound is enough. Our reading: Landau's lemma needs only an upper bound and a sign at real points, and here the sign comes from the shape of the residue, not from any hypothesis on zeros. `n(s)` counts zeros, so it is `≥ 0`. `s (1 - s) ≥ 0` on the real segment `(0, 1]`. The only source of negative residues, the twisted zeros, is cleared out of the box by the choice of `d`. A real zero in `(β, 1)` would give a positive residue, which the sign condition allows, and Landau's lemma still forces the residue to be `0`. So real zeros are excluded too, with no separate hypothesis on them. The file's header draws the same contrast with the literature, where a one-sided bound gives a zero-free half-plane under the extra hypothesis that there are no real zeros.

## Sources

- This statement: `New.LFunction_ne_zero_of_primeRemainder_le` (src/New/Reduction/Zeros/Criterion.lean line 37)
- Poles of the remainder's transform: `New.isPolar_primeRemainder` (src/New/Reduction/Zeros/PrimeError.lean line 414)
- Landau's lemma (one-sided form): `New.IsPolar.landau` (src/Lib/Analytic/Landau.lean line 217)
- Choice of the prime: `New.exists_entireL_quadTwist_ne_zero` (src/Lib/Analytic/QuadraticTwist.lean line 796)
- Non-vanishing on Re s ≥ 1: `New.entireL_ne_zero` (src/Lib/Analytic/EntireLFunction.lean line 131)
- The pole property of a transform, read from its own definition, which is where 'at most simple poles in Re s > 0' comes from: `New.IsPolar` (src/Lib/Analytic/EntireLFunction.lean line 76)
- Order zero exactly when there is no zero, used in step 6: `New.analyticOrderNatAt_entireL_eq_zero_iff` (src/Lib/Analytic/EntireLFunction.lean line 172)
- The transform of the remainder: `New.integral_primeRemainder` (src/New/Reduction/Zeros/PrimeError.lean line 293)
- Not opened: the proofs of Landau's lemma and of the choice of the prime; the comment on the latter says its proof plays a bound on bad primes against the divergence of the sum of log p / p over the class, without the prime number theorem for progressions, which is not checked here.
- Not opened: the residue step in the proof of the poles of the remainder's transform (the rest of that proof was read).
