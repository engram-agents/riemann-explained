## What this proof uses
- Standing assumptions: a prime `ℓ` with an isomorphism `ι` from `ℂ` to the algebraic closure of `ℚ_ℓ`; a CM field `E` containing a primitive 5040th root of unity and `ℚ(√−d)`, with `d ≡ 3` modulo `4`; an odd rank `a`; `Ω` an algebraic closure of `E`.
- The form: `f` of weight `κ` on the definite unitary group, spherical off a finite set `S` with Hecke polynomials `P`: nonzero, fixed by the integral points trivial at `S`, with polynomial `P(w)` at each split `w` with `w` and its conjugate off `S`. {lean New.IsSphericalOff}
- Its type: at a place `w₀ ∈ S` over a split prime of `ℚ(√−d)` prime to `d`, the matrices `≡ 1` modulo `w₀`, placed at `w₀`, act on `f` by a cuspidal type `χ`. {lean New.Variety.IsCuspidalType}
- The places `v` and `w'`: `v` and its conjugate are off `S`, `v` lies over the prime below `w₀` and is induced by an `ℓ`-adic embedding `ε`; `w'` lies over a split prime prime to `d`, and over the prime below `w₀` if `w'` is above `ℓ`. {lean New.GaloisRep.IsSplitPrimeToDisc}
- Free jumps: `a` integers `e_i` among the jumps of `κ` at `ε`, free: two vectors of natural numbers with the same sum, at most `(a + 1)²`, and the same weighted sum `Σ α_i e_i` are equal. {lean New.HasNoSmallRelations}
- Spherical above a place, with a relation `R`: at every place `A` of `Ω` over `w`, `r` is good, its jump multiplicities are related by `R` to those given, and the polynomial kills every geometric Frobenius at `A`. {lean New.GaloisRep.IsSphericalAbove}
- The representation for one embedding: under the hypotheses above other than the free jumps, for each complex embedding `τ₀` of `E` some continuous `ρ` is spherical above the places of most Frobenius data, above `v`, and above `w'` if `w'` and its conjugate are off `S`. {lean New.GaloisRep.exists_padicRep_of_cuspidal_type_at_embedding}
- Its jumps: there the jumps of `κ` at `τ₀` occur among the jumps of `ρ`, with no condition at the other embeddings, and `ι P(w)` kills the geometric Frobenius elements. {lean New.GaloisRep.exists_padicRep_of_cuspidal_type_at_embedding}
- Almost all places: for a finite set `S`, all but finitely many places `w` have `w` and its conjugate off `S` and are prime to `ℓ`. {lean New.GaloisRep.eventually_notMem_star_notMem}
- Prime norm: if `E` contains a primitive 5040th root of unity, a finite place whose norm is prime is split. {lean New.isSplit_of_q_prime}
- Hecke polynomials are monic: a Hecke polynomial of a nonzero form at a split place is monic of degree `a`. {lean New.HasHeckePolyAt.isMonicOfDegree}
- Frobenius data: a Frobenius datum is a place of prime norm, a place of `Ω` over it, and a geometric Frobenius element there. {lean New.FrobeniusDatum}
- Most Frobenius data: if a property holds at almost all places and, at the place of each Frobenius datum, implies a property of the datum, that property holds for most Frobenius data. {lean New.eventually_mostFrobenii}
- Joining the embeddings: let `P(w)` be monic of degree `a` at the places of most Frobenius data, prime to `ℓ`; let the `a` jumps of `κ` at `ε` be free; let a filter `F` on the places contain the place of `ε`. {lean New.GaloisRep.exists_galRep_charpoly_eq_of_forall_embedding}
- Its conclusion: if for each embedding `τ₀` some continuous `ρ` is spherical, with the jumps of `κ` at `τ₀` occurring, above most Frobenius places and eventually along `F`, then one continuous `r` of rank `a` has characteristic polynomials `P(w)` at most Frobenius elements and is spherical with exactly the jumps of `κ` eventually along `F`. {lean New.GaloisRep.exists_galRep_charpoly_eq_of_forall_embedding}

## Proof
1. For each complex embedding `τ₀`, the representation for one embedding gives `ρ`, spherical above most Frobenius places, above `v` and above `w'` when `w'` and its conjugate are off `S`, with the jumps of `κ` at `τ₀` occurring. {lean lines 851-852}
2. At most Frobenius data the place is prime to `ℓ` and `ι P` there is monic of degree `a`: almost all places are off `S` with their conjugates and prime to `ℓ`; the place has prime norm, so it is split, and there `P` is a Hecke polynomial of `f`, monic of degree `a`. {lean lines 853-859}
3. Joining the embeddings, with `F` the filter of the place `v` together with `w'` when `w'` and its conjugate are off `S` (`v` is the place of `ε`), gives one continuous `r` with characteristic polynomials `ι P` and exactly the jumps of `κ` eventually along `F`. {lean lines 860-861}
4. So `r` is spherical above `w'` with the jumps of `κ` when `w'` and its conjugate are off `S`. {lean lines 862-862}

## About this proof
Representations of a cuspidal type say that a form on the definite unitary group of odd rank `a`, spherical off a finite set `S` and of a cuspidal type at a split place `w₀ ∈ S`, with `a` free jumps at an `ℓ`-adic embedding whose place `v` is off `S` over the prime below `w₀`, has a continuous `ℓ`-adic representation of rank `a` with the Hecke polynomials as characteristic polynomials at most Frobenius elements. At a good place `w'` off `S` it is spherical with the jumps of the weight. The proof joins two results. One gives, for each complex embedding separately, a representation that sees the jumps at that embedding only. The other joins them into one representation of rank `a`, using the free jumps at `ε` to recover all the jumps. The depth is in the representation for one embedding, which carries almost all the weight (it rests on the cohomology of a PEL model).

## Not opened
- The proof of the representation for one embedding (transfer to definite frames, the cohomology of a PEL model, twists).
- The proof of the joining lemma (how free jumps pick out a summand of rank `a`).
- What "good" means at a place (unramified or crystalline) beyond these words, and the jumps of a weight.
