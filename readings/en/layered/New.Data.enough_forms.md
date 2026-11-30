## What this proof uses
- Standing assumptions: those of the statement for `D`; notation of the file's card, with `d` the target's dimension, `src` the ramified source forms and `D_X` the dimension of all source forms.
- The few-translates lemma: some set `t` of elements of `D.chosenGL` has `#t · dim src ≤ 5 d log(1 + 2b²)` and the ranges of the `s𝔭`, `s ∈ t`, span at least `(1 − 4/b²) d` dimensions; steps 2-5 read its proof. {lean New.Data.exists_le_finrank_iSup_range_normalizedPoincare}
- Through the few-translates lemma, the spreading theorem: for every space `F` of target forms, with share `α` of the target's dimension, some translate's preimage of `F` has dimension at most `(1 + α + 3ε₀)/2 · D_X`, `ε₀ = 1/(8b²)`. {lean New.Data.isSpread_goodPoincare}
- Through the few-translates lemma, few maps span almost everything: for nonzero finite-dimensional `V`, `W`, `0 < ε < 1/16` and maps spreading with error `3ε/2`, some `t` has `#t · dim V ≤ (5/2)(1 + log(1/(16ε))) dim W` and images spanning `≥ (1 − 16ε) dim W`. {lean New.IsSpread.exists_few_le_finrank_iSup_range}
- Through the few-translates lemma, the ramified forms are most of the source: `dim src ≥ (1 − f/(N − 1)) D_X`. {lean New.Data.le_finrank_ramifiedSourceForms}
- Through the few-translates lemma, the proportion: `f/(N − 1) ≤ b⁻⁸`. {lean New.Data.f_div_N_sub_one_le}
- Through the few-translates lemma, restriction loses codimension: restricting finitely many maps to a subspace `U` lowers the dimension of the span of their images by at most `#t · codim U`. {lean New.finrank_biSup_range_le}
- Through the few-translates lemma, the ranges: since `c_B`, `c_ss⁻¹ ≠ 0`, the range of `s𝔭` is the image of `src` under `#Ḡ e₀ s 𝒫`. {lean New.Data.range_normalizedPoincare}

## Proof
1. The target has dimension `d ≥ 1`. {lean lines 403-403}
2. With `ε = 1/(8b²) < 1/16`, the spreading theorem and few maps give translates `t` with `#t · D_X ≤ (5/2)(1 + log(1/(16ε))) d` whose images of all source forms span at least `(1 − 2/b²) d`. {lean lines 414-422} {ai}
   This is where the depth lies. When a share `α` of the target is already covered, the spreading theorem bounds the preimage of what is covered, so a well-chosen translate adds at least `((1 − α)/2 − 3ε₀/2) D_X` new dimensions, by an identity proved beside the few-maps lemma. Choosing greedily, each step multiplies the missing share by at most `1 − rate`, and about `log(1/(16ε))/rate` steps do, as the Lean comment in its proof says. The spreading is a Petersson-type second moment of Poincaré series; the repository's reading guide calls it filling.
3. As `(5/2)(1 + log(1/(16ε))) ≤ 5 log(1 + 2b²)` and `dim src ≤ D_X`, `#t · dim src ≤ 5 d log(1 + 2b²)`. {lean lines 423-425}
4. The codimension of `src`, times `#t`, is small: `#t · (D_X − dim src) ≤ #t · b⁻⁸ D_X ≤ (2/b²) d`. {lean lines 426-436}
5. Since restriction loses codimension, the images of `src` under `t`, which are the ranges of the `s𝔭`, span at least `(1 − 2/b² − 2/b²) d = (1 − 4/b²) d`. {lean lines 437-441}

## About this proof
Theorem B says that few translates of the map from the source to the target fill almost all of the target: some set `t` with `#t · dim src ≤ 5 d log(1 + 2b²)` has images spanning at least `(1 − 4/b²) d` dimensions. In the main inequality it fixes the family on which A and C are compared: B's count of translates enters the index bound, and its share `1 − 4/b²` is what makes `n ≥ d/2`. The proof is short and arithmetic. It applies a general greedy lemma (maps that spread cover a space in few steps) to the spreading theorem, then pays for passing from all source forms to the ramified ones, which are all but a share `b⁻⁸`. The depth is in the spreading theorem, a Petersson-type second moment of Poincaré series.

## Not opened
- The proof of the spreading theorem.
- The proof of the few-maps lemma beyond its comment.
- The proofs of the dimension bounds for the ramified forms, and the scale inequalities used in steps 3 and 4.
