## What this proof uses
- Standing assumptions: data `D`; a small non-split prime `p` that is not exceptional.
- A comparison of logarithmic bounds, used for the instance `2 ≤ (log b)²`. {lean New.Data.le_of_hasLogBound}
- Collisions far out cost little: if every collision at `p` has exponent `e ≥ o`, then `collisionSum p ∅ ≤ 2 f a / p^o`. {lean New.Data.collisionSum_le}
- The partner exponents `I_p` are positive. {lean New.mem_positivePartnerExponents}
- What a collision forces: a collision `(τ, e)` has `p ≠ d`, `e` odd, and `e` divisible by the order `o₀` of `−p` modulo `q₀`. {lean New.Data.IsCollision.ne_and_odd_and_dvd}
- Exceptional primes: `p` is exceptional if `χ_K(p) = −1`, `p ≢ ±1` modulo `m`, and the order `o₀` of `−p` modulo `q₀` is odd and at most `𝔯`, the least integer with `m ≤ p^𝔯`. {lean New.Data.IsExceptional} {lean New.Data.ceilLogLifts}
- The quadratic character takes the values `0` (at `p = d`), `1` or `−1`. {lean New.chiK_cases}

## Proof
1. Replace `(log b)²` in the loss by its lower bound `2`, and split on whether `p ≡ ±1` modulo `m`. {lean lines 170-171}
2. If `p ≡ ±1` modulo `m`, the loss is `m f (log b)² a / p ≥ 2 m f a / p`, and since every partner exponent is at least `1`, `m · collisionSum ≤ m · 2 f a / p`. {lean lines 172-175}
3. Otherwise every collision has `e ≥ 𝔯 + 1`, where `𝔯` is the least integer with `m ≤ p^𝔯`. {lean lines 176-180} {ai}
   A collision has `e` odd and a multiple of `o₀`, and `χ_K(p) = −1`. If `o₀` is even, there is no odd multiple, so no collision. If `o₀` is odd, then because `p` is not exceptional, `o₀ > 𝔯`, so `e ≥ o₀ ≥ 𝔯 + 1`.
4. Then `m · collisionSum ≤ m · 2 f a / p^{𝔯+1} ≤ 2 f a / p`, using `m ≤ p^𝔯`, and this is at most the loss `f (log b)² a / p`. {lean lines 181-183}

## About this proof
This bounds the price of the collisions at a small non-split prime that is not exceptional. It is the second case of the divisibility at one prime: there the collisions are paid inside the valuation, at the cost of one more loss. A collision at `p` needs an exponent `e` that is odd and a multiple of the order `o₀` of `−p` modulo `q₀`, and each collision costs `a/p^e`. When `p ≡ ±1` modulo `m`, the loss was given a factor `m` in advance, so it pays for `m` copies of the collisions with `e ≥ 1`. Otherwise, at a prime that is not exceptional, either `o₀` is even and there is no collision, or `o₀` is odd and larger than `𝔯`, so the first possible collision is so far out (`e > 𝔯`, `p^𝔯 ≥ m`) that its factor `p^{−e}` absorbs the `m`. At an exceptional prime this argument no longer gives the bound, and the development handles those primes by Hecke operators at a full mark instead; nothing read here shows that the bound fails there.

## Not opened
- Why a collision's exponent is an odd multiple of `o₀`: the a-places and the order of `−p` modulo `q₀`.
- The geometric sum behind the collision bound.
