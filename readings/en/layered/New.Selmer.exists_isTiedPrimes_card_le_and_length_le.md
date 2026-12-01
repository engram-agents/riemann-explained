## What this proof uses
- Standing assumptions: a CM field `E` and the Galois group `Gal(Ω/E)`, `Ω` an algebraic closure of `ℚ`; a prime `ℓ` and the ring `O` of integers of a finite extension of `ℚ_ℓ`, with its normalized valuation `v` (`v(ϖ) = 1` for a uniformiser `ϖ`); and the data of the next line. {lean New.Selmer.SelmerDatum}
- The data: a finite set `S₀` of finite places, an element `g₀` of `Gal(Ω/E)`, and finitely many Selmer data `T_i` (7.4.22) for `S₀` and `g₀`, of ranks `n_i`. {lean New.Selmer.SelmerDatum}
- The hypotheses: `g₀` is inertial at a place of `S₀` prime to `ℓ`; for a natural number `μ`, the residue field of `O` has more than `2 n_i v(ℓ^μ) + 1` elements for each `i`; and `W` is a neighbourhood of `g₀`. {lean New.Selmer.exists_isTiedPrimes_card_le_and_length_le}
- The conclusion (7.4.164): there is `s` such that every `L > μ` has a first prime `P₀`, a set `Q` of primes, and data and slopes for them, as on the next line. {lean New.Selmer.exists_isTiedPrimes_card_le_and_length_le}
- Its properties: `Q` is a set of tied primes for `S₀`, `W` and `L`, for the condition that an element acts trivially on `T_i` modulo `ℓ^μ`; `#Q ≤ s`; and each tied Selmer group of `T_i` modulo `ℓ^μ` has length over `O` at most its global term plus its places term (7.4.23, 7.4.24). {lean New.Selmer.IsTiedPrimes} {lean New.Selmer.reduceModPow} {lean New.Selmer.SelmerDatum.globalTerm} {lean New.Selmer.SelmerDatum.placesTerm}
- Tied primes (7.4.13), the primes: `Q` contains `P₀`; its primes have prime norm, they and their conjugates lie outside `S₀`, and no conjugate of a prime of `Q` lies in `Q`; each `v` in `Q` carries a place, a Frobenius element `φ_v`, a tame generator `γ_v`, a character to `ℤ/ℓ^L`, and a slope for each datum. {lean New.Selmer.IsTiedPrimes}
- Tied primes, the conditions: `φ_{P₀}` lies in `W` and `P₀` has slope `0`; no prime of `S₀` or later prime of `Q` divides the norm of `P₀`; the characters take prescribed values at the later Frobenius elements; and where the slope for `i` at `v` is not zero, the condition for `i` holds at `φ_v` and at `φ_v^{-c}`. {lean New.Selmer.IsTiedPrimes}
- The tied Selmer group (7.4.35): the locally constant cocycles modulo `α` that vanish at the element `γ_*` of `T_i`, obey its local conditions, are unramified outside its places, `Q` and `Q̄`, and satisfy the ties `z(γ_v) = slope · z(φ_v)` at the primes of `Q` and their conjugates. {lean New.Selmer.SelmerDatum.tiedSelmer}
- The total (7.4.163, 7.4.160): if `ϖ^m` divides `ℓ^μ`, then for any conditions and `W` some `b`, independent of `L` and of the primes, bounds the sum over `i` and `1 ≤ k ≤ m` of the lengths of the tied Selmer groups modulo `ϖ^k` of every set of tied primes with all slopes `0`. {lean New.Selmer.exists_totalTiedLength_le} {lean New.Selmer.totalTiedLength}
- A first prime (7.4.151): if `g₀` is inertial at a place of `S₀` prime to `ℓ` and `W` is a neighbourhood of `g₀`, then for any conditions and every `L` some prime `P₀`, with data, alone and with all slopes `0`, is a set of tied primes. {lean New.Selmer.exists_isTiedPrimes_singleton}
- Descent (7.4.162): let the condition for `i` be acting trivially on `T_i` modulo `ℓ^μ`, `μ < L`, `ϖ` a uniformiser with `ϖ^m ∣ ℓ^μ`, and the residue field have more than `2 n_i m + 1` elements; then the next line holds for every set of tied primes with first prime `P₀`. {lean New.Selmer.exists_isTiedPrimes_length_tiedSelmer_le}
- Its result: there are tied primes with the same `P₀`, at most the old number plus the total of the old set in number, whose tied Selmer groups modulo `ϖ^m` have length at most the global term plus the places term. {lean New.Selmer.exists_isTiedPrimes_length_tiedSelmer_le}

## Proof
1. Choose a uniformiser `ϖ` of `O`; then `ℓ^μ` is associated to `ϖ^m` for some `m`, and the hypothesis on the residue field reads: more than `2 n_i m + 1` elements. {lean lines 683-687}
2. With the condition that an element acts trivially on `T_i` modulo `ℓ^μ`, the total gives `b`; put `s = 1 + b`, and let `L > μ`. {lean lines 688-690}
3. A first prime gives `P₀` such that `{P₀}`, with all slopes `0`, is a set of tied primes. {lean lines 691-692}
4. Descent from `{P₀}` gives `Q` with the same `P₀`, at most `1` plus the total of `{P₀}` in number, with the bound on its tied Selmer groups modulo `ϖ^m`. {lean lines 693-694}
5. As `{P₀}` has all slopes `0`, its total is at most `b`, so `#Q ≤ 1 + b = s`. {lean lines 695-696}
6. The ideals `(ℓ^μ)` and `(ϖ^m)` are equal, so the tied Selmer groups modulo `ℓ^μ` are those modulo `ϖ^m`. {lean lines 697-700}

## About this proof
This is the descent step that supplies auxiliary primes: for Selmer data unramified outside `S₀`, it finds, at every level `L > μ`, a set of tied primes of bounded size `s`, starting with a prime whose Frobenius element is near `g₀`, such that every tied Selmer group modulo `ℓ^μ` has length at most the global term plus the places term. The proof starts from one prime with slopes `0`, applies the descent lemma (7.4.162), and bounds the number of primes it adds by the total length of the tied Selmer groups of that one prime, which is bounded independently of `L` (7.4.163). Its user builds twist polynomials from these primes (7.4.261).

## Not opened
- The proofs of the descent lemma (7.4.162), of the bound on the total (7.4.163) and of the first prime (7.4.151).
- The definitions of the Selmer data, the global and places terms, the auxiliary prime data and the local conditions, beyond the words above.
