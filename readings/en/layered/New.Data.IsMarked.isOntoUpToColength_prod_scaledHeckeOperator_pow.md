## What this proof uses
- Standing assumptions: data `D`; a prime `p` with an embedding of `ℂ` in `ℂ_p`; a marked set `Λ` of primes above `p`.
- One scaled Hecke operator: for `l` in a marked set, the Hecke operator at `l` scaled by `p^{A_l}` keeps the integral source forms and is onto modulo `p^{j₀}` up to an index dividing `p^i` with `i ≤ (12 A_l/(m p) + j₀/(m² f)) · dim`. {lean New.Data.IsMarked.isOntoUpToColength_scaledHeckeOperator}
- Exponents add under products: if each factor of a product keeps `M` and is onto modulo `z^s` up to an index of exponent at most `c_i`, the product does so with exponent at most `Σ c_i`. {lean New.IsOntoUpToColength.prod}
- The marked primes cost at most one loss: `m · Σ_{l ∈ Λ} (12 A_l/(m p) + j_p/(m² f)) ≤ loss p`. {lean New.Data.IsMarked.mul_sum_heckeScalingExponent_le_loss}

## Proof
1. Write `Y^m` as the product of the scaled Hecke operators over the list of `m` copies of `Λ`, and give each factor its cost `12 A_l/(m p) + j_p/(m² f)`, with `j₀ = j_p`. {lean lines 335-338}
2. Each factor keeps the integral source forms and is onto modulo `p^{j_p}` up to its cost times `dim`, so the product is too, up to the sum of the costs. {lean lines 339-342}
3. The product over `m` copies of `Λ` is `Y^m`, and the sum of the costs is `m · Σ_{l ∈ Λ} cost(l)` times `dim`. {lean lines 343-351}
4. The marked-primes bound turns that sum into at most `loss p · dim`. {lean lines 352-355}

## About this proof
At an exceptional prime the divisibility at one prime removes a module, `Y^m M + p^{j_p} M` (that this takes the place of paying the collisions inside the valuation is the reader's own remark), where `M` is the integral source forms and `Y` is the product of Hecke operators at a marked set `Λ` of primes above `p`, each scaled by `p^{A_l}` (`A_l` is `a` times the number of a-places inducing `l`). This theorem says that removal is cheap. `Y^m` keeps `M`, and the module it reaches together with `p^{j_p} M` has index dividing `p^c` with `c ≤ loss p · dim`, the same loss the other cases pay in the valuation. The cost is additive over the `m |Λ|` factors of `Y^m`, so everything rests on one operator's colength and on the marked-primes lemma, which bounds the total cost for a marked set (its proof is not opened here).

## Not opened
- One scaled Hecke operator's colength: why it is onto modulo `p^{j₀}` up to `(12 A_l/(m p) + j₀/(m² f)) · dim`.
- The marked-primes bound on `Σ A_l`.
- Why forms in `Y^m M + p^{j_p} M` have composite lifts of the required valuation.
