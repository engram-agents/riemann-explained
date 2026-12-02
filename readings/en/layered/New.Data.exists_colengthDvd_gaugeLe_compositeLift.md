## What this proof uses
- Standing assumptions: data `D` for parameters `P`; a prime `p` with an embedding of `ℂ` in `ℂ_p`.
- Expanding a chain datum: every chain datum `Ψ` has a weak chain datum `Ψ'` with the same composite lift, `compositeLift ϑ Ψ φ = restrictedChain ϑ Ψ' φ` on every source form. {lean New.Data.IsChainDatum.exists_isWeakChainDatum_compositeLift_eq}
- Integrality away from `N` and `d`: for `p` prime to `N(ϑ)`, the norm of the twist's modulus, with `p ≠ N` and `p ≠ d`, the restricted chain sends an integral source form to an integral form. {lean New.Data.IsWeakChainDatum.gaugeLe_restrictedChain_one}
- No gain at split or large primes: `gain p = 0` if `χ_K(p) = 1` or `p ≥ x₁`. {lean New.Data.gain_eq_zero}
- The chain at a small non-split prime: for `p < x₁` non-split and prime to `N(ϑ)`, the restricted chain of an integral source form has valuation at least `gain p − loss p − m · collisionSum p ∅`. {lean New.Data.IsWeakChainDatum.gaugeLe_restrictedChain_collisionSum}
- The loss pays for the collisions: for `p < x₁` non-split and not exceptional, `m · collisionSum p ∅ ≤ loss p`. {lean New.Data.mul_collisionSum_le_loss}
- A full mark exists: for an exceptional `p < x₁` there is a set `Λ` of primes above `p`, induced by a-places, disjoint from its conjugate, containing for each a-place the prime it induces or that prime's conjugate. {lean New.Data.exists_isFullMark}
- The Hecke colength: for a marked `Λ` with scaled Hecke operator `Y`, `Y^m` keeps the integral source forms `M`, and `Y^m M + p^{j_p} M` has index in `M` dividing `p^c` with `c ≤ loss p · dim`. {lean New.Data.IsMarked.isOntoUpToColength_prod_scaledHeckeOperator_pow}
- The lift on the marked module: for a full mark, the composite lift of a source form in `Y^m M + p^{j_p} M` has valuation at least `gain p − 2 loss p`. {lean New.Data.IsChainDatum.gaugeLe_compositeLift_of_isFullMark}
- The level prime, colength: the up-integral forms have colength dividing `N^l` with `l ≤ m f b · dim` in the `N`-integral source forms. {lean New.Data.exists_colengthDvd_upIntegralForms_pow}
- The level prime, valuation: for a chain datum and a ramified up-integral source form, the composite lift has, at every point `g` and moved by `g⁻¹`, coordinates of `N`-adic absolute value at most `N^{2 m f b}`. {lean New.Data.gaugeLe_compositeLift_at_N}

## Proof
1. Split into four cases: `p ≠ N` split or at least `x₁`; `p < x₁` non-split and not exceptional; `p < x₁` exceptional; `p = N`. Away from `N`, expand the chain datum into a weak one. {lean lines 415-423}
2. If `p ≠ N` splits or is at least `x₁`, then `p ≠ d`, the gain is `0`, and on all integral source forms the restricted chain is integral, with `l = 0`. {lean lines 424-436}
3. If `p < x₁` is non-split and not exceptional, the allowed loss is `2 loss p`, and on all integral source forms the valuation is at least `gain p − loss p − m · collisionSum ≥ gain p − 2 loss p`, with `l = 0`. {lean lines 437-448} {ai}
   This is the case in which the divisibility of the jets, prime sums less collisions, passes to the composite lift, weakened by one loss. Nothing is removed from the module: the jets are divisible enough for every integral source form, because the collisions at a non-exceptional prime cost at most one loss.
4. If `p < x₁` is exceptional, take a full mark `Λ` and its scaled Hecke operator `Y`: on `Y^m M + p^{j_p} M`, of colength at most `p^{loss · dim}`, the valuation is at least `gain p − 2 loss p`. {lean lines 449-462} {ai}
   At an exceptional prime the development does not pay the collisions on every form. Instead a module is removed: the forms in the image of a power of Hecke operators at the marked primes, plus `p^{j_p}` times everything. The price moves from the valuation to the index, which is what the allowed loss also bounds.
5. If `p = N`, the gain is `0` since `x₁ ≤ N`, the allowed loss is `2 m f b`, and on the up-integral forms, of colength at most `N^{m f b · dim}`, the `N`-adic bound `N^{2 m f b}` gives the claim. {lean lines 463-480}

## About this proof
This is where the count of jets enters Theorem A. At each prime `p` it gives a module of source forms, of index at most `p^{allowedLoss(p) · dim}` in the integral ones, on whose ramified members the composite lift (`m` theta lifts glued by the chain datum, restricted to `Y_m`) is divisible by `p` to at least `gain p − allowedLoss p`, for every twist whose modulus has norm prime to `p` and every chain datum. The gain is `m` times the prime sums of the count (`Σ s_p`), so this is the place where, in the words of the reading of the main inequality, 'the lifts are guaranteed divisible by the actual prime sums'. The allowed loss is `2 loss p` at a small non-split prime, with `loss p = f a (log b)²/p` (times `m` if `p ≡ ±1` modulo `m`), `2 m f b` at the level `N`, and `0` elsewhere; that these losses, summed against `log p`, stay within the error unit is a separate lemma, used by the theorem that uses this one. The four cases show where the difficulty sits: split and large primes need nothing, a typical non-split prime pays its collisions inside the valuation, an exceptional one pays them in the index through Hecke operators at marked primes, and the level prime is handled by its own operator.

## Not opened
- The jet divisibility of the restricted chain at a small non-split prime, through the count.
- The bound on the collision sum at a non-exceptional prime.
- Full marks, the scaled Hecke operators and their colength.
- The level prime: the up-operator and the `N`-adic bound.
- The expansion of a chain datum into a weak one.
- That the allowed losses, summed against `log p`, stay within the error unit.
