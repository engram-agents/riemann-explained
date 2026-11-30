## What this proof uses
- Standing assumptions: data `D` for parameters `P`; a prime `p`, a set `S` of infinite places, a place `τ` and a natural number `e` such that `(τ, e)` is a collision at `p` outside `S`.
- Partner exponents: `I_p` is the odd positive numbers if `χ_K(p) = −1`, all positive numbers if `p = d`, and empty otherwise. {lean New.mem_positivePartnerExponents} {lean New.mem_partnerExponents}
- The prime `d` has no partner of the same class: if the place `−p^e σ` has the same class modulo `q₀` as `σ`, then `p ≠ d`. {lean New.Data.ne_d_of_placeClass_eq}
- When the partner of an a-place is an a-place: for odd `e` and an a-place `τ`, the place `(−p^e) τ` is an a-place if and only if the order `o₀` of `−p` modulo `q₀` divides `e`. {lean New.Data.placeOfInt_mul_mem_aPlaces_iff}

## Proof
1. Unfold the collision: `e` is a positive partner exponent, and `τ` and `(−p^e) τ` are both a-places, that is, both `≡ 1` modulo `q₀`, so, for `p` prime to `q₁`, `−p^e ≡ 1`; this rules out `p = d`, so `p` is inert, `e` is odd, and `o₀` divides `e`. {lean lines 135-136} {ai}
   That `p` is prime to `q₁` is the reader's remark: a non-split `p` does not divide `q₁`, as in 2.3.82; the proof is one computation on place classes that takes no such hypothesis. Why `d` is ruled out, by the reader's own algebra on the congruence `d ≡ q₀/2 − 1` modulo `q₀` (the lemma's proof was not opened): since `4` divides `q₀`, `(q₀/2)² ≡ 0`, so for odd `e`, `−d^e = (−d)^e ≡ (1 + q₀/2)^e ≡ 1 + q₀/2`, and for even `e`, `d² ≡ 1` gives `−d^e ≡ −1`. Neither is `1` modulo `q₀`.

## About this proof
A collision at `p` is a pair `(τ, e)`, with `e` a positive partner exponent, such that `τ` and its partner `(−p^e) τ` are both a-places, places `≡ 1` modulo `q₀`, outside a given set. Apart from an error term, it is where the comparison of gain and deduction at a small non-split prime fails ('only collisions lose'), and its cost is paid separately. This lemma says when that can happen. For `p` prime to `q₁` the class of `(−p^e) τ` is the class of `τ` times `−p^e`, so both are a-places exactly when `−p^e ≡ 1` modulo `q₀`. At an inert prime `e` is odd, so `−p^e = (−p)^e` and the condition is that the order `o₀` of `−p` modulo `q₀` divides `e`. The prime `d` itself never collides. So collisions sit at exponents that are odd multiples of `o₀`. The bound on the collision sum uses this when `p ≢ ±1` modulo `m` and `p` is not exceptional. The reader's algebra in step 1 uses `18480 ∣ q₀` and `d ≡ q₀/2 − 1` modulo `q₀`, both stated for the fixed parameters in the development's definition of `q₀` and `d`.

## Not opened
- Why `d` has no partner of the same class (the reader's algebra above is not the lemma's proof).
- The equivalence between a-places and the order of `−p`.
