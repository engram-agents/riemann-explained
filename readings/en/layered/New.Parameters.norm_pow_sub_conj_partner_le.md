## What this proof uses
- Galois elements as Frobenius powers: for `p ∤ q₁` and a ring map `φ` from `𝓞 E` to characteristic `p`, `φ(σ_v x) = φ(c x)^{p^n}` for all `x` exactly when it holds at the root of unity and `(p/d)^n e φ(√−d) = φ(√−d)`, with `(c, e)` the identity with sign `1` or conjugation with sign `−1`. {lean New.Parameters.forall_map_galOfPlaceInt_eq_pow_iff}
- Primes dividing `q₁` split in `K`: for a prime `p ∣ q₁`, `(p/d) = 1`. {lean New.Parameters.chiK_eq_one_of_dvd}
- Places multiply: `Φ(v v') x = Φ(v)(σ_{v'} x)`, the embedding at a product of places is the embedding at `v` after the Galois element of `v'`. {lean New.Parameters.phi_mul}
- Embeddings commute with conjugation: a complex embedding of the CM field `E` takes `x̄` to the complex conjugate of its image. {lean New.map_star_complex}
- The image of `√−d`: the element `√−d` of `𝓞 E` comes from `√−d` in `K`, and every chosen embedding restricts on `K` to the inclusion. {lean New.Parameters.phi_algebraMap}
- Divisibility by `π_p` as a norm: an integer of `ℂ_p` is divisible by `π_p` exactly when its norm is at most that of `π_p`. {lean New.piPrimeInt_dvd_iff}

## Proof
1. Let `φ` be `τ` followed by reduction modulo `π_p`: a ring map from `𝓞 E` to the integers of `ℂ_p` modulo `π_p`, a ring of characteristic `p`. {lean lines 141-151}
2. At `√−d`, `(p/d)^e · (−1) · φ(√−d) = φ(√−d)`: for `p = d`, `φ(√−d) = 0`, and for inert `p`, `(p/d) = −1` and `e` is odd. {lean lines 152-161}
3. As `p ∤ q₁`, the Galois element of the place `−p^e` acts on reductions as conjugation followed by the `p^e`-th power: `φ(σ_{−p^e} ᾱ) = φ(α)^{p^e}`. {lean lines 162-168} {ai}
   The two generators decide it. At the root of unity, `σ_{−p^e} ζ = ζ^{−p^e} = conj(ζ)^{p^e}`, by the choice of the partner. At `√−d`, the Galois element is trivial, the Frobenius power multiplies by `(p/d)^e` and conjugation by `−1`, so the condition of step 2 is exactly what is needed. It holds for the odd `e` at an inert prime and for every `e` at `p = d`: the partner exponents.
4. The left side, read at `τ`, is `conj(τ'(α))`, since `τ' = −p^e τ` and complex embeddings commute with conjugation. {lean lines 169-172}
5. So `τ(α)^{p^e} − conj(τ'(α))` reduces to zero, that is, it is divisible by `π_p`. {lean lines 173-174}

## About this proof
This is the arithmetic fact under the pairing of places in part 2. The field `E` is `K = ℚ(√−d)` with the roots of unity of order `q₁` adjoined, and its infinite places are a torsor under `Gal(E/K) = (ℤ/q₁)ˣ`. At a prime `p` that does not split in `K` (and so does not divide `q₁`), raising to the power `p^e` at one place `τ` is, modulo `π_p`, complex conjugation at the place `−p^e τ`. Which `e` work is decided by `√−d` alone: Frobenius multiplies it by `(p/d)^e`, conjugation by `−1`, and the two signs must cancel. They cancel for odd `e` at an inert prime and for all `e` at `p = d`, where `√−d` vanishes modulo `π_p`. Those are the partner exponents, and they are why only non-split primes count and why the gain `γ_p` sums `p^{−e}` over odd `e` at an inert prime. The lemma's one user is its conjugate form, which the coupling lemma for resolutions of the identity uses.

## Not opened
- The criterion for a Galois element to act as a Frobenius power, from the two generators.
- Why a Frobenius power multiplies the reduction of `√−d` by `(p/d)^e`.
- The conjugate form of this lemma and its use for the coupling.
