## What this proof uses
- Standing assumptions: those of the statement; in the next lines, `q = q₀`.
- The remainder: for `q ≥ 1` and a prime `d`, `R_q(x) = Σ_{1 ≤ n ≤ x} λ(n) (1/n − 1/x) − log x / φ(q) − c_q`, with `c_q = Re G_q(1)`, `G_q` a mean of the log-derivatives of the `E_χ`, the constant for which `R_q(x) → 0` (for `d ≠ 2` not dividing `q`). In words, the error of a weighted sum over prime powers `n ≡ 1` modulo `q` from its expected size `log x / φ(q)`. {lean New.primeRemainder}
- The weight: `λ(n) = Λ(n) (1 − (n/d))` for `n ≡ 1` modulo `q` and `0` otherwise, with `Λ` the von Mangoldt function and `(n/d)` the Legendre symbol. {lean New.lambdaKResidueClass}
- The entire L-functions: `E_χ(s)` is `L(s, χ)`, times `s − 1` when `χ` is principal, and `χ (·/d)` is `χ` multiplied by the Legendre symbol `(·/d)`. {lean New.entireL} {lean New.quadTwist}
- Poles of the remainder's transform: for a prime `d ≡ 7 mod 8` and `q` prime to `d`, the function `v ↦ R_q(e ^ v)` is measurable with `|R_q(e ^ v)| ≤ C e ^ v` for `v ≥ 0`, and its transform continues meromorphically to `ℂ`, with at most simple poles in `Re s > 0` and none at `1`. {lean New.isPolar_primeRemainder}
- Its residues: at `s` with `Re s > 0` the residue is `(Z(s) - Z'(s)) / (φ(q) s (1 - s))`, read as `0` at `s = 1`, with `Z`, `Z'` the sums over `ψ` mod `q` of the orders of zero at `s` of `E_ψ` and of `E_{ψ (·/d)}`. {lean New.isPolar_primeRemainder}
- Landau's lemma (one-sided form): if a function with such a transform is at most `e ^ ((β - 1) v)` for large `v`, with `β > 0`, and its residues at real points right of `β` have real part `≥ 0`, its transform has no pole in `Re s > β`. {lean New.IsPolar.landau}
- Choice of the prime: for `β > 1/2`, a height `H` and an invertible class mod `N` whose primes are `≡ 7` mod 8 and prime to `N`, a prime `d` of the class has no `E_{χ (·/d)}`, `χ` mod `N`, vanishing in `β ≤ Re s`, `|Im s| ≤ H`. {lean New.exists_entireL_quadTwist_ne_zero}
- Non-vanishing on Re s ≥ 1: no `E_χ` vanishes in `Re s ≥ 1`. {lean New.entireL_ne_zero}

## Proof
1. Choose a prime `d ≡ d₀` mod `q₀` such that no twisted `E_{χ (·/d)}`, `χ` mod `q₀`, vanishes in the closed region `β ≤ Re s`, `|Im s| ≤ |Im ρ|`. {lean lines 47-56}
2. Let `n(s)` be the sum over `χ` mod `q₀` of the orders of zero of `E_χ` at `s`; for `β < Re s`, `|Im s| ≤ |Im ρ|` the residue of the transform of `v ↦ R_{q₀}(e ^ v)`, built from the prime `d` of step 1, is `r(s) = n(s) / (φ(q₀) s (1 - s))`. {lean lines 57-64} {ai}
   In the region the twisted orders are `0`, so the terms that could make a residue negative are gone. The factor `1 / (s (1 - s))` comes from the shape of the remainder: it is built from two weighted sums, with weights `1/n` and `1/x`, and in the transform the first gives the Dirichlet series over `s - 1` and the second over `s`, so their difference carries `1 / (s (s - 1))`. That is read from the proof of the transform for `Re s > 2`; the residue step itself was not opened.
3. For every real `x > β`, `Re r(x) ≥ 0`. {lean lines 65-74} {ai}
   This is the whole reason a one-sided bound is enough: Landau's lemma asks only for an upper bound and this sign, and the sign comes from the shape of the residue, not from a hypothesis on zeros. A real zero in `(β, 1)` gives a positive residue, which the sign allows, and step 4 still forces the residue to be `0`; so real zeros are excluded with no hypothesis of their own. At `x = 1` the formula reads `0 / 0`; the residue there is `0`, since the transform has no pole at `1`, and the Lean text takes the quotient as `0`.
   1. If `x ≤ 1`, then `x (1 - x) ≥ 0` and `n(x) ≥ 0`, so `r(x) ≥ 0`. {lean lines 69-71}
   2. If `x ≥ 1`, non-vanishing on `Re s ≥ 1` gives `n(x) = 0`, so `r(x) = 0`. {lean lines 72-74}
4. Since `R_{q₀}(e ^ v) ≤ e ^ ((β - 1) v)` for large `v` and `β > 1/2 > 0`, Landau's lemma gives `r(ρ) = 0`. {lean lines 75-78}
5. As `ρ ≠ 0`, `ρ ≠ 1` and `φ(q₀) ≠ 0`, this forces `n(ρ) = 0`, so no `E_χ` vanishes at `ρ`; since `E_ψ(ρ)` is `L(ρ, ψ)`, or `(ρ - 1) L(ρ, ψ)` for principal `ψ`, `L(ρ, ψ) ≠ 0`. {lean lines 79-91}

## About this proof
The theorem turns an upper bound on a weighted count of primes into a zero-free half-plane `Re s > β` for every `L(s, ψ)` mod `q₀`. The hypothesis is asked for every prime `d` of the class, before `ψ` and `ρ` are chosen; the proof then uses one prime, picked after `ρ` so that the twisted functions have no zero in a region reaching up to the height of `ρ`. With the twisted zeros out of the way, every residue at a real point right of `β` is `≥ 0`, which is exactly what Landau's lemma needs from a one-sided bound. Nothing bounds the remainder from below, and nothing is assumed about real zeros: a real zero would give a positive residue, and Landau's lemma still forces it to be `0`. The file's header draws the contrast with the literature, where a one-sided bound for such a weighted sum gives a zero-free half-plane under the extra hypothesis that there are no real zeros.

## Not opened
- The proofs of Landau's lemma and of the choice of the prime. The comment on the latter says its proof plays a bound on bad primes against the divergence of the sum of `log p / p` over the class, without the prime number theorem for progressions; that is not checked here.
- The residue step in the proof of the poles of the remainder's transform (the rest of that proof was read).
