## What this proof uses
- Standing assumptions: data `D`; a twist `ϑ` with a weak chain datum `Ψ`; a small non-split prime `p` (non-split in `K` and below `x₁`) prime to the norm of the twist's level; an integral source form `v`.
- Small non-split primes are away from the levels: a non-split `p < x₁` divides neither `M` nor `M N`, and differs from `N`. {lean New.Data.IsSmallNonsplit.not_dvd_M_mul_N}
- Standard data: for a weak chain datum and `p ≠ N` prime to the norm of the twist's level, the datum of each tuple at each stage is standard for `δ = π̄_M`, where `M = π_M π̄_M`, and for every `δ` if `p ∤ M`. {lean New.Data.IsWeakChainDatum.translateDatum_mem_standardData}
- One lift raises valuations by its divisibility bound: at a non-split `p`, a standard datum of the kernel of the lift from `X_j` to `X_{j+1}` raises `p`-adic valuations by `divisibilityBound p j ∅`. {lean New.Data.mem_raises_neg_divisibilityBound}
- Only collisions lose: `divisibilityBound p j ∅ ≥ gain p / m − collisionSum p ∅ − f a (log b)²/(p m)`. {lean New.Data.le_divisibilityBound}
- The loss: `loss p ≥ f a (log b)²/p`. {lean New.Data.le_loss}
- A chain of raising lifts: if every stage's datum raises valuations by its bound, the restricted chain of an integral source form has valuation at least the sum of the bounds over the `m` stages. {lean New.Data.IsWeakChainDatum.gaugeLe_restrictedChain_of_mem_raises}

## Proof
1. As `p < x₁` is non-split, it divides neither `M` nor `N`; with `p` prime to the norm of the twist's level (a hypothesis), the datum of every tuple at every stage `j` is standard, and lift `j` raises valuations by `divisibilityBound p j ∅`. {lean lines 194-201}
2. At each stage, by 'only collisions lose', `−divisibilityBound p j ∅ ≤ collisionSum p ∅ + (loss p − gain p)/m`. {lean lines 202-210}
3. Summing over the `m` stages, the restricted chain has valuation at least `gain p − loss p − m · collisionSum p ∅`. {lean lines 211-216} {ai}
   Each of the `m` lifts counts the same primes once more: the count of jets is made per lift, and the gain of the whole chain is `m` times the per-lift prime sums. This is why the gain carries the factor `m`.

## About this proof
This lemma is the last link between the count of jets and the composite lift. A composite lift is a chain of `m` theta lifts `X_0 → X_1 → ⋯ → X_m`, combined by a weak chain datum. At a small non-split prime, which is away from both levels, and which is assumed prime to the norm of the twist's level, the datum of each lift is standard, and a standard datum raises `p`-adic valuations by the divisibility bound of its stage, the quantity that the count of jets produces. 'Only collisions lose' bounds that from below by the stage's share of the gain less the collisions and a logarithmic term. Adding the `m` stages gives a valuation of at least `gain p − loss p − m · collisionSum p ∅` for the image of any integral source form. At a non-exceptional prime the collisions are paid by one more loss (`m · collisionSum ≤ loss`), which is the second case of the divisibility at one prime.

## Not opened
- Why a standard datum raises valuations by the divisibility bound: the jets of the lift kernel.
- The chain lemma that adds the stages.
