## What this proof uses
- Standing assumptions: those of the statement for `D`, with `D_X` the dimension of all source forms.
- The data `D`, for parameters `q₀` (a modulus) and a prime: scales `x`, `x₁` and `b`, the number `m` of lifts, a set of places of a CM field `E`, the `b`-places, which carry the weight `b`, and primes for the levels, among them `p₀`, `p₁` and the level `N`; `a = x b`, and `f` is the number of infinite places of `E`. {lean New.Data}
- The source `src`: the ramified source forms, the algebraic forms on `X₀` of a fixed weight and level whose translates by the powers `z_w^i`, `0 ≤ i < N − 1`, sum to `0` at each prime `w` dividing `π`, where `π π̄ = N` and `z_w` reduces to a generator of the units modulo `w`. {lean New.Data.SourceForm} {lean New.Data.ramifiedSourceForms}
- The target: the good forms on `Y₀`, the image of the idempotent `e₀` of `ℂ[𝖦]` on the forms of principal level at the chosen places above `p₀`, `p₁`, where `𝖦` is the product, over the chosen places, of the groups `GL_r` of their residue fields, and `#𝖦` its order; `d_T` is its complex dimension. {lean New.Data.targetForms} {lean New.Data.targetDim} {lean New.Data.chosenGL}
- The translates `s𝔭`, for `s ∈ 𝖦`: the maps `φ ↦ c_B c_ss⁻¹ #𝖦 e₀ s 𝒫 φ` from the source to the target, where `𝒫` sends a source form to the form on `Y₀` that represents its Bessel period, `c_ss` is the constant of the seesaw identity and `c_B = ∏ l^(−g_l)` over the non-split primes `l` below `x₁` and `N`, `g_l = ⌊gain_l − err_l⌋`. {lean New.Data.normalizedPoincare} {lean New.Data.poincare} {lean New.Data.invGainFactor}
- The few-translates lemma: some set `t` of elements of `D.chosenGL` has `#t · dim src ≤ 5 d_T log(1 + 2b²)` and the ranges of the `s𝔭`, `s ∈ t`, span at least `(1 − 4/b²) d_T` dimensions; steps 2-5 read its proof. {lean New.Data.exists_le_finrank_iSup_range_normalizedPoincare}
- Through the few-translates lemma, the spreading theorem: for every space `F` of target forms, with share `α` of the target's dimension, some translate's preimage of `F` has dimension at most `(1 + α + 3ε₀)/2 · D_X`, `ε₀ = 1/(8b²)`. {lean New.Data.isSpread_goodPoincare}
- Through the few-translates lemma, few maps span almost everything: for nonzero finite-dimensional `V`, `W`, `0 < ε < 1/16` and maps spreading with error `3ε/2`, some `t` has `#t · dim V ≤ (5/2)(1 + log(1/(16ε))) dim W` and images spanning `≥ (1 − 16ε) dim W`. {lean New.IsSpread.exists_few_le_finrank_iSup_range}
- Through the few-translates lemma, the ramified forms are most of the source: `dim src ≥ (1 − f/(N − 1)) D_X`. {lean New.Data.le_finrank_ramifiedSourceForms}
- Through the few-translates lemma, the proportion: `f/(N − 1) ≤ b⁻⁸`. {lean New.Data.f_div_N_sub_one_le}
- Through the few-translates lemma, restriction loses codimension: restricting finitely many maps to a subspace `U` lowers the dimension of the span of their images by at most `#t · codim U`. {lean New.finrank_biSup_range_le}
- Through the few-translates lemma, the ranges: since `c_B`, `c_ss⁻¹ ≠ 0`, the range of `s𝔭` is the image of `src` under `#𝖦 e₀ s 𝒫`. {lean New.Data.range_normalizedPoincare}

## Proof
1. The target has dimension `d_T ≥ 1`. {lean lines 403-403}
2. With `ε = 1/(8b²) < 1/16`, the spreading theorem and few maps give translates `t` with `#t · D_X ≤ (5/2)(1 + log(1/(16ε))) d_T` whose images of all source forms span at least `(1 − 2/b²) d_T`. {lean lines 414-422} {ai}
   This is where the depth lies. When a share `α` of the target is already covered, the spreading theorem bounds the preimage of what is covered, so a well-chosen translate adds at least `((1 − α)/2 − 3ε₀/2) D_X` new dimensions, by an identity proved beside the few-maps lemma. Choosing greedily, each step multiplies the missing share by at most `1 − rate`, and about `log(1/(16ε))/rate` steps do, as the Lean comment in its proof says. The spreading is a Petersson-type second moment of Poincaré series; the repository's reading guide calls it filling.
   1. Both spaces are nonzero, as few maps needs: the target by step 1, and all source forms because they are isomorphic to the coordinate space on classes and Bessel coordinates (4.4.786), which is nonzero: there are classes, and each Bessel system is nonzero. {lean lines 414-414}
3. As `(5/2)(1 + log(1/(16ε))) ≤ 5 log(1 + 2b²)` and `dim src ≤ D_X`, `#t · dim src ≤ 5 d_T log(1 + 2b²)`. {lean lines 423-425}
4. The codimension of `src`, times `#t`, is small: `#t · (D_X − dim src) ≤ #t · b⁻⁸ D_X ≤ (2/b²) d_T`. {lean lines 426-436}
   1. The last inequality holds as `b` is large: the Lean compares `b⁻⁸ · 5 log(1 + 2b²)` with `2/b²` through the data's scale inequalities; as a check by hand, it already holds for `b ≥ 2`. {lean lines 429-429}
5. Since restriction loses codimension, the images of `src` under `t`, which are the ranges of the `s𝔭`, span at least `(1 − 2/b² − 2/b²) d_T = (1 − 4/b²) d_T`. {lean lines 437-441}

## About this proof
Theorem B says that few translates of the map from the source to the target fill almost all of the target: some set `t` with `#t · dim src ≤ 5 d_T log(1 + 2b²)` has images spanning at least `(1 − 4/b²) d_T` dimensions. In the main inequality it fixes the family on which A and C are compared: B's count of translates enters the index bound, and its share `1 − 4/b²` is what makes `n ≥ d_T/2`. The proof is short and arithmetic. It applies a general greedy lemma (maps that spread cover a space in few steps) to the spreading theorem, then pays for passing from all source forms to the ramified ones, which are all but a share `b⁻⁸`. The depth is in the spreading theorem, a Petersson-type second moment of Poincaré series.

## Not opened
- The proof of the spreading theorem.
- The proof of the few-maps lemma beyond its comment.
- The proofs of the dimension bounds for the ramified forms, and the scale inequalities used in steps 3 and 4.
