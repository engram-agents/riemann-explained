## What this proof uses
- Standing assumptions: data `D`; a small non-split prime `p`; an index `j < m`; a set `S` of infinite places.
- The gain at `p`: `gain p / m = ∑_τ s_p(a, τ) + k ∑_σ s_p(w(σ), σ)`, over a-places `τ` and all places `σ`, where `s_p(y, τ) = v(π_p) ∑_{e ∈ I_p} (y/p^e − w((−p^e) τ))₊`. {lean New.Data.gain}
- The share of one place: the share of `τ` in `gain p / m`, plus `v a/x₁` for an a-place in `S`, is at most `v` times its partner, collision and error series, plus `γ_p` times its low columns and `a` if `τ` is an a-place in `S`. {lean New.Data.localPrimeSum_add_le_mul_tsum_partnerTerm_add}
- Low columns are cheap: `γ_p` times the number of columns at `τ` of height below `n_{j+1}` other than `1` is at most `a/(p m)`. {lean New.Data.gammaPrime_mul_lowColumns_le}
- Partner terms against the prediction: `v` times the sum of the partner terms, less `2 f a/(p m)`, is at most the predicted divisibility of the diagrams with the height-one columns at `S` removed. {lean New.Data.sub_le_predictedDivisibility}
- Removed boxes: the boxes removed with the height-one columns at `S` are the `a` boxes of each a-place in `S`. {lean New.Data.boxes_sub_boxes_eraseHeightOne}
- The box count: `1 + log_p max(B, 1) ≤ (log b)²`. {lean New.Data.one_add_logb_boxes_le}

## Proof
1. Put `u = a/(p m)`, `γ = γ_p` and `v = v(π_p)`, with `0 < v ≤ 1`. The finite error `v · ⌈log_p x₁⌉ · 2x^60` is at most `u` by the scale inequalities. {lean lines 510-522}
2. At each place `τ`, the share of `τ` in `gain p / m`, plus `v a/x₁` for an a-place in `S`, is at most `v` times its partner terms, plus `γ a` if `τ` is an a-place in `S`, plus its collisions and `2u`. {lean lines 523-533} {ai}
   This is where the prime sum meets the diagram. Term by term in `e`, the gain `(y/p^e − w((−p^e)τ))₊` is compared with the partner term, which compares the columns at `τ` with those at its partner `(−p^e)τ`. The comparison carries an extra `a/p^e` only when `τ` is in `S` or when `τ` and its partner are both a-places whose long rows are kept: a collision, paid in full. The low columns cost at most `u`.
3. Summing over the `f` places: `gain/m` plus `v a/x₁` per a-place in `S` is at most `v` times all partner terms, plus `γ a` per a-place in `S`, plus `collisionSum`, plus `2fu`. {lean lines 534-541}
4. The logarithmic error `n_{j+1}³ (1 + log_p max(B, 1))` is at most `u`, and `5 f u ≤ f a (log b)²/(p m)`. {lean lines 542-547}
5. Unfold the divisibility bound: the boxes removed with the height-one columns at `S` are the `a` boxes of each a-place in `S`, and each is credited the full gain `γ_p`. {lean lines 548-549}
6. The partner terms, less `2fu`, are at most the predicted divisibility; adding the bounds gives the claim. {lean lines 550-554}

## About this proof
This is the bridge from the count of part 2 ('Derivatives that count primes') to the upper bound. The divisibility bound is what the count proves about the jets of the theta functions (the reader's own pointer): the predicted divisibility of the diagrams, plus the full gain for each removed box, less a logarithmic error. The lemma, for a non-split `p < x₁`, says it is at least `gain p / m`, the prime sums at `p`, less the collisions, plus a term for the places of `S`, less a logarithmic loss `f a (log b)²/(m p)`. Why prime sums: the gain per box is `γ_p = v(π_p) ∑_{e ∈ I_p} p^{−e}`; that this is Legendre's count of `p` in a factorial restricted to the partner exponents is the reader's own remark. For inert `p`, `v(π_p) = 1` and `I_p` is the odd `e`, and `1 − χ_K(p^e)` is `2` for odd `e` and `0` for even `e`; so `s_p(y, τ) = (2 log p)^{−1} ∑_e Λ(p^e)(1 − χ_K(p^e))(y/p^e − w((−p^e)τ))₊`, the local prime sum. For `p = d`, `χ_K(d) = 0` and `v(π_d) = 1/2` give the same identity. These identities, with the factor `(2 log p)^{−1}`, are the reader's own computation; the development writes `Λ_K = Λ(1 − χ_K)` for the weight. Split primes contribute nothing (`I_p` is empty). Besides the places of `S`, a collision is the place where the partner of an a-place is again an a-place with its long row kept; `m` times their total, the collision sum, is bounded by the loss, for a non-exceptional prime and `S` empty, in a separate lemma.

## Not opened
- The term-by-term comparison of the gain with the partner terms, place by place.
- The definition of the partner term and of the predicted divisibility.
- How the collision sum is bounded by the loss, with marked sets and exceptional primes.
- How the divisibility bound is attained by the jets: the count, and the lifts that carry it.
