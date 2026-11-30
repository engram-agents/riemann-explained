## What this proof uses
- An exceptional prime is inert in `K`. {lean New.Data.IsExceptional.chiK_eq_neg_one}
- For an exceptional prime the order `o₀` of `−p` modulo `q₀` is odd. {lean New.Data.IsExceptional.odd_o₀}
- For an exceptional prime, no prime of `E` above `p` equals its complex conjugate. {lean New.Data.IsExceptional.star_ne}
- The prime induced by an infinite place lies above `p`. {lean New.Data.p_mem_inducedPlace}
- For odd `e` and an a-place `τ`, the place `(−p^e) τ` is an a-place exactly when `o₀` divides `e`. {lean New.Data.placeOfInt_mul_mem_aPlaces_iff}
- For `p` inert and `e` odd, the prime induced by `(−p^e) σ` is the conjugate of the prime induced by `σ`. {lean New.Data.inducedPlace_neg_pow_mul_of_odd}

## Proof
1. Choose a linear order on the primes of `E` and let `Λ` be the primes induced by a-places that are smaller than their conjugates. {lean lines 232-235}
2. `Λ` is disjoint from its conjugate, consists of primes induced by a-places, and `p` is exceptional and small, so `Λ` is a marked set. {lean lines 236-240}
3. For an a-place `τ`, the place `(−p^{o₀}) τ` is an a-place, since `o₀` is odd and divides itself, and it induces the conjugate of the prime induced by `τ`. {lean lines 241-245}
4. That prime differs from its conjugate, so one of the two is smaller and lies in `Λ`. {lean lines 246-248}

## About this proof
A full mark is what the divisibility at an exceptional prime needs: a set `Λ` of primes above `p`, induced by a-places, containing exactly one of each conjugate pair met by an a-place. The Hecke operators at `Λ` then cut out the module of small index. The construction is to order the primes and keep the smaller of each pair. Two facts make this possible. Primes above an exceptional `p` come in genuine conjugate pairs, since none equals its conjugate. And the pair is reachable from inside the a-places: because `o₀` is odd, moving an a-place by `−p^{o₀}` gives another a-place, and it induces the conjugate prime. So both members of each pair are induced by a-places, and the smaller one is in `Λ`.

## Not opened
- Why no prime above an exceptional `p` equals its conjugate.
- Why `(−p^e) σ` induces the conjugate prime for odd `e`.
