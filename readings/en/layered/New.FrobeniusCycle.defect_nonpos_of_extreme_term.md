## What this proof uses
- Standing assumptions: a Frobenius cycle `T` with `L` letters `s ∈ ℤ/L` (`FrobeniusCycle`): a power `P ≥ 5` of a prime `p`, a local ring `W` with `q = P^L` residue classes, ring maps `ι_s : W → R`, alternately even and odd, with `ι_{s+1} ≡ ι_s^P` modulo `p`, and `w ∈ R` with `w² = p`. {lean New.FrobeniusCycle} {lean New.FrobeniusCycle.P} {lean New.FrobeniusCycle.q}
- The variables (`rootVar`): polynomials `f` over `R` in variables `(j, s)`, `j` among `k` indices and `s` a letter, with `f_γ` the coefficient of the exponent `γ`. For indices `b ≠ b′`, `Y_s` is `(b′, s)` for even and `(b, s)` for odd `s`, and `X_s` is the other of the two. {lean New.FrobeniusCycle.rootVar}
- Translates (`polyAction`, `rootSL`): `SL₂(W)` placed in the rows and columns `b`, `b′` of `GL_k(W)` acts on the polynomials; in the letter `s`, `g` acts through `ι_s(g)` if `s` is even and through `ι_s` of the inverse transpose if `s` is odd. {lean New.FrobeniusCycle.polyAction} {lean New.rootSL}
- Levels (`gaussFiltration`, `adicFiltration`): for real weights `c` of the variables, with `c·γ` the weight of an exponent `γ`, a polynomial `f` lies at level `h` when `w^⌈h − c·γ⌉` divides each `f_γ` (no condition where `h − c·γ ≤ 0`). {lean New.gaussFiltration} {lean New.adicFiltration}
- Defect weights (`defectWeight_eq`, 3.6.95): the defect of an exponent `α` at the letter `i` along `(b, b′)` is `(ν − ν′) / (q − 1)`. Here `ν` is the total of `α` for the weights `q` at `Y_i` and `P^{(s−i) mod L}` at `Y_s` for `s ≠ i`, and `q ν′` its total for the weights `q P^{(s−i) mod L}` at `X_s`, each `0` elsewhere. {lean New.FrobeniusCycle.RootAt.defectWeight_eq} {lean New.FrobeniusCycle.defectWeight}
- Zeros against degree (`weight_zeroOrder_mul_card_le`, 3.6.126): if `c(Y_s) − c(X_s) ∈ [1/2, 1]` for every `s`, every translate of `f` by `SL₂(W)` in the rows and columns `b`, `b′` lies at level `l + c·α`, and `w^{l+1}` does not divide `f_α`, then `ν q ≤ q ν′`. {lean New.FrobeniusCycle.RootAt.HasBoundedIncrements.weight_zeroOrder_mul_card_le}
- Sizes (`one_lt_q`, 3.6.20; `cast_card_pos`, 3.6.64): `q > 1`, as `P ≥ 5` and `L ≥ 1`; and `q > 0` as a real number. {lean New.FrobeniusCycle.one_lt_q} {lean New.FrobeniusCycle.RootAt.cast_card_pos}
- The data: a letter `i`, indices `b ≠ b′`, weights `c` with `c(Y_s) − c(X_s) ∈ [1/2, 1]` for every `s`, a polynomial `f`, an exponent `α` and a natural number `l`, with every translate of `f` as above at level `l + c·α` and `w^{l+1}` not dividing `f_α`. {lean New.FrobeniusCycle.defect_nonpos_of_extreme_term}
- The conclusion: the defect of `α` at the letter `i` along `(b, b′)` is at most `0`. {lean New.FrobeniusCycle.defect_nonpos_of_extreme_term}

## Proof
1. Fix the letter `i` and the root `(b, b′)`, `b ≠ b′`, as the data at which the counts are taken. {lean lines 949-949}
2. Zeros against degree gives `ν q ≤ q ν′`. {lean lines 950-952}
3. `q > 1`. {lean lines 953-953}
4. By defect weights, summed over the variables of `α`, the defect of `α` is `(ν − q ν′ / q) / (q − 1)`. {lean lines 954-956}
   With two letters (`L = 2`; alternation needs `L` even) and `P = 5`, so `q = 25`, the weights are `25` at `Y_i` and `25` at `X_i`. An exponent with `m₁` at `Y_i` and `m₂` at `X_i` has `ν = 25 m₁`, `q ν′ = 25 m₂` and defect `(25 m₁ − m₂) / 24`; step 2 reads `625 m₁ ≤ 25 m₂`, so `m₂ ≥ 25 m₁` and the defect is at most `0`, with `0` exactly at `m₂ = 25 m₁`.
5. As `q − 1 > 0`, it remains to show `ν ≤ q ν′ / q`. {lean lines 957-957}
6. This is step 2 divided by `q > 0`. {lean lines 958-958}

## About this proof
This is the root lemma: a term of `f` that is least among all translates by `SL₂(W)` along one root, in the sense of the level hypotheses, has defect at most `0` at every letter. By the docstring, these bounds along the roots are Pieri's inequalities for the exponent of such a term. The proof only rewrites the defect as `(ν − ν′) / (q − 1)` and divides; the work is in zeros against degree (3.6.126). By the comment that opens its proof, an auxiliary binary form modulo `w^{l+1}` has degree `ν + q ν′`, vanishes to order exactly `ν` at infinity and to order at least `ν` at the other `q` rational points, so `ν + q ν ≤ ν + q ν′`. Its users are 3.6.130 and 3.6.131.

## Not opened
- The proofs of zeros against degree, defect weights and the two size facts.
- The proofs of 3.6.130 and 3.6.131, and how zeros against degree uses `w^{l+1} ∤ f_α`.
- The definitions of the Frobenius cycle, the action on polynomials, the levels, the defect and the zero and pole orders, beyond the words above.
