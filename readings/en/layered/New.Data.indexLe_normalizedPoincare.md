## What this proof uses
- Standing assumptions: those of the statement for the data `D`, with `E₃ = f a log³ b`.
- The data `D`, for parameters `q₀` (a modulus) and a prime: scales `x`, `x₁` and `b`, the number `m` of lifts, a set of places of a CM field `E`, the `b`-places, which carry the weight `b`, and primes for the levels, among them `p₀`, `p₁` and the level `N`; `a = x b`, and `f` is the number of infinite places of `E`. {lean New.Data}
- The source `src`: the ramified source forms, the algebraic forms on `X₀` of a fixed weight and level whose translates by the powers `z_w^i`, `0 ≤ i < N − 1`, sum to `0` at each prime `w` dividing `π`, where `π π̄ = N` and `z_w` reduces to a generator of the units modulo `w`. {lean New.Data.SourceForm} {lean New.Data.ramifiedSourceForms}
- The target: the good forms on `Y₀`, the image of the idempotent `e₀` of `ℂ[𝖦]` on the forms of principal level at the chosen places above `p₀`, `p₁`, where `𝖦` is the product, over the chosen places, of the groups `GL_r` of their residue fields, and `#𝖦` its order; `d` is its complex dimension. {lean New.Data.targetForms} {lean New.Data.targetDim} {lean New.Data.chosenGL}
- The translates `s𝔭`, for `s ∈ 𝖦`: the maps `φ ↦ c_B c_ss⁻¹ #𝖦 e₀ s 𝒫 φ` from the source to the target, where `𝒫` sends a source form to the form on `Y₀` that represents its Bessel period, `c_ss` is the constant of the seesaw identity and `c_B = ∏ l^(−g_l)` over the non-split primes `l` below `x₁` and `N`, `g_l = ⌊gain_l − err_l⌋`. {lean New.Data.normalizedPoincare} {lean New.Data.poincare} {lean New.Data.invGainFactor}
- Index at most `δ` (index here means the logarithmic index): numbers `δ_l = e_l ≥ 0` with `Σ δ_l log l ≤ δ` over the primes, and at each place `ι ∣ l` a matrix `u` over `𝒪_ι`, the same for every twist, with each `Σ_k u_ik y_k` integral at `ι` for every twist of level prime to `l` and `det u` of valuation at most `δ_l` (the loss). {lean New.TwistedLattice.IndexLe}
- The one-translate lemma: for one `s`, a finite family of images `s𝔭 φ` of integral ramified forms `φ` has index at most `dim src · 2E₃`; steps 2-4 read its proof. {lean New.Data.indexLe_of_mem_image_normalizedPoincare}
- Through the one-translate lemma, the errors: the numbers `err_l ≥ 0`, a choice from the divisibility of the composite lift, have `Σ_l err_l log l ≤ E₃` over every finite set of primes. {lean New.Data.sum_divisibilityError_mul_log_le}
- Through the one-translate lemma, the local divisibility: at each place over `l`, `j ≤ err_l D_X` and ONE module `S`, receiving the integral ramified forms with determinant dividing `l^j`, on which the composite lift has valuation `≥ gain_l − err_l` for every twist of level prime to `l` and every chain datum. {lean New.Data.exists_colengthDvd_gaugeLe_divisibilityError}
- Through the one-translate lemma, index from colength: if `e_l ≥ 0`, `Σ_l e_l log l ≤ δ`, and at every place over `l` the family lies in a module carried into the integral vectors with determinant dividing `l^j`, `j ≤ e_l`, the index is at most `δ`. {lean New.TwistedLattice.indexLe_of_colengthDvd}
- Through the one-translate lemma, half the dimension: `D_X ≤ 2 dim src`, where `D_X` is the dimension of all source forms. {lean New.Data.finrank_sourceForm_le_two_mul}
- Through the one-translate lemma, the integrality lemma: at a place `ι` over `l`, if for every twist of level prime to `l` and every chain datum the composite lift of `φ` has valuation `≥ gain_l − err_l`, then `s𝔭 φ` is integral at `ι`; step 3 reads its proof. {lean New.Data.normalizedPoincare_mem_integralVectors}
- Through the integrality lemma, the seesaw identity: for each twist there is one chain datum `Ψ` such that, for every ramified `φ`, the lower chain of `c_ss⁻¹ 𝒫 φ` is the composite lift of `φ` by `Ψ`. {lean New.Data.exists_lowerChain_poincare_eq}
- Through the integrality lemma, the valuation of `c_B`: at a prime `l`, `|c_B|_l = |l^(−g_l)|_l`. {lean New.Data.norm_invGainFactor}
- Through the integrality lemma, the good part keeps integrality: for a twist, if `c` times its lower chain of `z` is integral at a place, so is `c` times its lower chain of `#𝖦 e₀ s z`. {lean New.Data.goodProjTranslate_mem_integralForms}
- Indices add over translates: a family whose members lie in sets `A_s`, `s ∈ t`, all of whose finite families have index at most `δ`, has index at most `#t δ`. {lean New.TwistedLattice.indexLe_card_mul}

## Proof
1. Since indices add over translates, it suffices to show, for one translate `s`, that images `s𝔭 φ` of integral `φ` have index at most `dim src · 2E₃`. {lean lines 376-379}
2. Fix `s` and a place over `l`; take the module `S` of the local divisibility: colength dividing `l^j`, `j ≤ err_l D_X`, and every composite lift on it of valuation at least `gain_l − err_l`. {lean lines 356-358}
3. For `φ ∈ S`, `s𝔭 φ` is integral at the place: the integrality lemma, whose proof takes three moves. {lean lines 304-336}
   1. Through the seesaw identity: for each twist `ϑ` of level prime to `l`, some chain datum `Ψ` makes the lower chain of `c_ss⁻¹ 𝒫 φ` the composite lift of `φ` by `Ψ`; by step 2 that lift has valuation `≥ gain_l − err_l ≥ g_l`, so `l^(−g_l)` times it is integral. {lean lines 311-319}
   2. Through the valuation of `c_B`: `|c_B|_l = |l^(−g_l)|_l`, so `c_B` times the lower chain of `c_ss⁻¹ 𝒫 φ` is integral at the place. {lean lines 320-330}
   3. Through the good part keeping integrality: the lift of `s𝔭 φ` is `c_B` times the lift of `#𝖦 e₀ s c_ss⁻¹ 𝒫 φ`, which stays integral. {lean lines 331-336} {ai}
      A (a) needed the seesaw identity at the trivial twist only; here it is needed at every twist allowed at `l`, because integrality is asked of every twisted lift.
4. So at each place over `l` the images of `S` are integral with loss `j ≤ D_X err_l`; summing, `Σ_l D_X err_l log l ≤ D_X E₃ ≤ 2 dim src · E₃`. {lean lines 348-368}

## About this proof
Theorem A (b) bounds the logarithmic index of the images: forms `s𝔭 φ`, `s` in a set `t` of translates, `φ` integral, become integral at every place after a loss of total size at most `#t · dim src · 2 f a log³ b`. It is the second half of the upper bound in the main inequality, and the partner of A (a). A (a) divides the size of the lifts by `c_B`, the gains fixed in advance; A (b) shows that this division costs little, because the composite lift really is divisible by the gains, up to errors whose total is `E₃`, on a submodule of small colength. So the remainder enters through a pair: the size of the composite lift in A (a) and its divisibility here. The depth lies in the divisibility theorem; this proof assembles it with the seesaw identity and the valuation of `c_B`.

## Not opened
- The proof of the divisibility of the composite lift, of which `err_l` is a choice of numbers: the depth of this theorem.
- The proofs of the seesaw identity and of the good part keeping integrality.
- The proofs of the two index lemmas and of the dimension bound.
