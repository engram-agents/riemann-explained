## What this proof uses
- Standing assumptions: admissible data `D` with field `E`, `m = 2ϱ + 2` lifts, upper chain `X_0, …, X_m` and lower chain `Y_0, …, Y_m`; a linear form `t` on the values of forms on `X_0` and an archimedean point `g` of `U(Y_0)`, fixed for the whole statement.
- The map and the bound: `𝒫` is the Poincaré map at `g` and `t`; `B = M^(f n²)`, with `M` the principal level and `n` the rank of `X_m` (by definition, as the proof's comment says).
- Twists: a twist is a tame character whose tame part is non-trivial at every place of its modulus `Q`; so lemmas stated for every tame character apply to every twist. {lean New.Data.Twist}
- The seesaw unfolding: given `t` and `g`, there is ONE number `c₀` (possibly `0`) such that for every tame character `ϑ` and every ramified `φ`, the `m` lifts along the lower chain take `𝒫 φ` to `c₀` times the restriction to `Y_m` of the upper chain of lifts of `φ` with twist `ϑ` and tensor of finite data `φ_ξ = seesawDatum ϑ`. Order: ∃ c₀ ∀ ϑ ∀ φ. {lean New.Data.exists_lowerChainUpTo_poincareAt_eq}
- The tensor `φ_ξ` is a bounded combination: there is ONE number `C` such that for every tame character `ϑ`, with `q` the norm of its modulus, `φ_ξ` is a finite sum `Σ r_x C · (vacuum data translated by x)` over admissible translations `x`, each `B^(2m) r_x` integral at the primes not dividing `q`, and, if the modulus is empty, `Σ |σ(r_x)| ≤ B^(2ϱ+2)` for every automorphism `σ` of `ℂ`. {lean New.Data.exists_isAdmissibleCombination_seesawDatum}
- Its order: ∃ C ∀ ϑ. {lean New.Data.exists_isAdmissibleCombination_seesawDatum}
- Clearing the denominator: if `d ≠ 0` and `z` is such a combination of the `C · v_x` with denominator `d` and size `B'`, then for any number `a`, `u · a · z` is a combination of the `v_x` themselves with denominator `1` and size `d B'`, where `u = d/(aC)`, or `u = 1` if `aC = 0`. {lean New.Seesaw.IsAdmissibleCombination.normUnit_smul}
- Supported translations: every admissible translation `x` for `q` has an admissible `x'` that vanishes at all places prime to `M q` and gives the same translated data. {lean New.Data.exists_supported_translateDatum_eq}
- Roots of unity: if each `v_x`, `x ∈ A`, is a root of unity times some `v'_y`, `y ∈ A'`, then a combination of the `v_x` is one of the `v'_y`, with the same denominator and size. Used here with the root of unity `1`. {lean New.Seesaw.IsAdmissibleCombination.of_eq_isOfFinOrder_smul}
- Lifts up to the top: for a tame character `ϑ`, if the lifts of a form `f` on `Y_0` up to `Y_m` equal the restriction to `Y_m` of a form `ψ` on `X_m`, then the lower chain of `f` is the restriction of `ψ`, read as algebraic forms. {lean New.Data.lowerChain_eq_of_lowerChainUpTo_eq}
- Invariance: for every tame character `ϑ`, `φ_ξ` is jointly invariant (fixed by the levels of `X_0, …, X_(m−1)`, with the identity on `X_m`). {lean New.Data.isInvariant_seesawDatum}

## Proof
1. Take `c₀` from the seesaw unfolding and `C` from the combination lemma; neither depends on `ϑ` or `φ`. {lean lines 629-630}
2. Put `u = B^(2m)/(c₀ C)`, or `u = 1` if `c₀ C = 0`, and `c = u⁻¹`. So `c ≠ 0`, and `c` depends only on `t`, `g` and `D`. {lean lines 631-635}
3. Fix a twist `ϑ`. Clearing the denominator with `a = c₀` and `d = B^(2m)`: `u c₀ φ_ξ` is a combination of translated vacuum data with coefficients integral away from `q`, and, if the modulus is empty, of size at most `B^(2m) B^(2ϱ+2)`. {lean lines 636-640}
4. Replacing each translation by a supported one with the same data, `u c₀ φ_ξ` is the glued tensor of some `Ψ` whose support is admissible and vanishes at the places prime to `M q`. {lean lines 641-647}
5. Since `m = 2ϱ + 2`, the size is `B^(2m) B^(2ϱ+2) = B^(3m) = M^(3 f m n²)`, the bound a chain datum asks for. {lean lines 648-654}
6. The glued tensor of `Ψ` is `u c₀ φ_ξ`, a multiple of an invariant tensor, so it is invariant; hence `Ψ` is a chain datum for `ϑ`. {lean lines 655-656}
7. For every ramified `φ`, the unfolding and step 4 give that the lower chain of `u · 𝒫 φ` is the composite lift of `φ` by `Ψ`; dividing by `u` gives the identity with `c = u⁻¹`. {lean lines 657-660} {ai}
   The order of the quantifiers comes from step 1: `c₀` and `C` are chosen before `ϑ`, so one `c` serves every twist, while `Ψ` is chosen after `ϑ`. One case the statement does not exclude: if `c₀ C = 0`, then `u = 1`, the glued tensor of `Ψ` is `0`, so the right side is the lift with zero data; that it then vanishes, and the left side with it, uses that the lift is linear in its data, which I did not open. So `c ≠ 0` does not say that the identity is non-degenerate; that the lifts are not zero is not part of this theorem.

## About this proof
The seesaw identity says that, for a fixed linear form and archimedean point, one nonzero number `c` serves every twist: each twist has a chain datum `Ψ` with the lower chain of lifts of the Poincaré series of `φ` equal to `c` times the composite lift of `φ` by `Ψ`, for every ramified source form `φ`. Theorems A (a) and A (b) both rest on it: A (a) at the trivial twist, to turn the lower chain into a composite lift whose size is known, and A (b) at every twist allowed at a prime, to carry the divisibility of the composite lift to the lower chain. The proof shown here is bookkeeping. The analytic content is in the seesaw unfolding, which moves a Bessel period up the lower chain one lift at a time; the arithmetic content is in the bound on the combination, whose coefficients have no new denominators away from the conductor of the twist. This proof clears the one common denominator `B^(2m)`, moves the translations to supported ones, and checks the bounds that make `Ψ` a chain datum.

## Not opened
- The proof of the seesaw unfolding (the induction over the outer integrals, the classes `Ω_j`, and the identity at the top of the chain).
- The proof of the bound on the combination `φ_ξ`.
- The proofs of the invariance of `φ_ξ` and of the lemma on supported translations.
- The definition of the Poincaré map and of the lifts.
