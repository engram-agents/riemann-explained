## What this proof uses
- Standing assumptions: data `D`, with the length `x` of the prime sum, the second cut-off `x₁` and the weight `b` at the `b`-places; the `m`-fold twists `ϑ`, the modulus of each with norm `N(ϑ)`; `𝖦` the finite product of general linear groups over the residue fields at the chosen places, with `e₀` the central idempotent of `ℂ[𝖦]` that cuts out the good part.
- Target forms: the good forms on `Y₀`, the image of `e₀` on the forms of principal level at the chosen places above `p₀`, `p₁`. {lean New.Data.targetForms} {lean New.Data.goodForms}
- The lifts `Θ_ϑ`: on target forms, the composite `ι_ϑ` of the `m` lifts from `Y₀` to `Y_m` for the twist `ϑ`. {lean New.Data.Θ}
- Auxiliary forms: a target form `y` is auxiliary for scalars `γ(ϑ)` if each `γ(ϑ) Θ_ϑ y` is integral at every prime not dividing `N(ϑ)`, and every conjugate of `Θ_1 y` has squared norm at most `exp(2 x₁² b²)`. {lean New.Data.IsAuxiliaryForm}
- The good projection of a translate: for `s ∈ 𝖦`, the map from forms of principal level on `Y₀` to the good part that translates by `s` and applies `|𝖦| e₀`. {lean New.Data.goodProjTranslate}
- Up to a norm power: `c` has absolute value `f` up to a norm power if `‖c(ϑ)‖² = C N(ϑ)^k f(ϑ)²`, with a real `C` and an integer `k` independent of `ϑ`. {lean New.Data.HasAbsUpToNormPower}
- Short lifts span (5.5.393): there are nonzero `c(ϑ)`, of absolute value the product `F` of the turn ratios up to a norm power, such that the forms of principal level on `Y₀` are spanned by those `y` satisfying the next line. {lean New.Data.exists_span_short_lifts_eq_top}
- Its two conditions: each `(c(ϑ)/c(1)) ι_ϑ y` is integral at every prime not dividing `N(ϑ)`, and every conjugate of every value of the trivial-twist chain of lifts of `y` has squared norm at most `exp(x^202 b²)`. {lean New.Data.exists_span_short_lifts_eq_top}
- Normalising at the trivial twist (5.4.67): if `c` has absolute value `f` up to a norm power, `f ≥ 0`, `f(1) = 1` and `c(1) ≠ 0`, then for some integer `e`, `‖c(ϑ)/c(1)‖ = N(ϑ)^{e/2} f(ϑ)` for all `ϑ`. {lean New.Data.HasAbsUpToNormPower.exists_norm_div_eq}
- Turn ratios: `turnRatio(i, j, ϑ)` is a product of `D.t` ratios of Hecke values of the product of the `(i+1)`-th and `(j+1)`-th untwisted lift characters at the twist `ϑ^{j+1}`. {lean New.Data.turnRatio}
- For `i, j < m` it is a ramified ratio (5.5.251), hence nonnegative (5.4.71) and equal to `1` at the trivial twist (5.4.72). {lean New.Data.isRamifiedRatio_turnRatio} {lean New.Data.IsRamifiedRatio.nonneg} {lean New.Data.IsRamifiedRatio.apply_one}
- Integrality survives the good projection (3.5.104): if `c ι_ϑ z` is integral at a prime place, so is `c ι_ϑ(|𝖦| e₀ s z)`. {lean New.Data.goodProjTranslate_mem_integralForms}
- Size survives it (3.5.105): for each automorphism `σ` of `ℂ`, if every value of the trivial-twist chain of lifts of `z`, conjugated by `σ`, has squared norm at most `exp B`, the lift of `|𝖦| e₀ s z` has squared norm at most `exp(x^99 + B)` at `σ`. {lean New.Data.normSqAt_goodProjTranslate_le}
- Comparing magnitudes: `x^99 + x^202 b² ≤ 2 x₁² b²`, from the logarithmic bounds the data carry. {lean New.Data.le_of_hasLogBound}

## Proof
1. Take the constants `c(ϑ)` and the spanning forms with short lifts. The product `F(ϑ)` of the turn ratios over `i, j < m` is nonnegative, and `F(1) = 1`. {lean lines 66-81}
2. Normalising at the trivial twist gives an integer `e` with `‖c(ϑ)/c(1)‖ = N(ϑ)^{e/2} F(ϑ)`. Take `γ(ϑ) = c(ϑ)/c(1)`: it is nonzero, and `γ(1) = 1`. {lean lines 82-90}
3. The good projection of the identity translate is onto the good part, so the images of the spanning forms span the target forms. {lean lines 91-95}
4. Each image is auxiliary for `γ`: integrality survives the good projection, and the squared norms are at most `exp(x^99 + x^202 b²) ≤ exp(2 x₁² b²)`. {lean lines 96-101}

## About this proof
This gives the auxiliary forms: scalars `γ(ϑ)`, one for each `m`-fold twist, normalised so that `γ(1) = 1` and of absolute value `N(ϑ)^{e/2}` times the product of the turn ratios, and a spanning set of target forms whose lifts, scaled by `γ`, are integral away from the modulus of the twist and small at the trivial twist. The work is in 5.5.393, which finds forms on `Y₀` with integral and short lifts that span. This proof normalises the constants at the trivial twist and passes to the good part by `|𝖦| e₀`, which keeps integrality and costs a factor `exp(x^99)` in size; the comparison of magnitudes absorbs that factor into `exp(2 x₁² b²)`. Its user is 5.1.25.

## Not opened
- The proof of 5.5.393, where the short spanning forms are built.
- The proofs of 5.4.67, 5.5.251 and the two lemmas on the good projection (3.5.104, 3.5.105).
- The definitions of the chain of lifts, of the turn ratios and of the logarithmic bounds, beyond the words above.
