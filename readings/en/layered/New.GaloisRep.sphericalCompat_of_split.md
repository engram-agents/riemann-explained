## What this proof uses
- Standing assumptions: a prime `ℓ` with an isomorphism `ι` from `ℂ` to the algebraic closure of `ℚ_ℓ`; a CM field `E` containing a primitive 5040th root of unity and `ℚ(√−D)`, with `D ≡ 3` modulo `4`; an odd rank `a`; a finite place `u` of `E`; `Ω` an algebraic closure of `E`.
- The hypothesis: `u` and every place of `E` above `ℓ` lie over primes of `ℚ(√−D)` that split and are prime to `D`. {lean New.GaloisRep.IsSplitPrimeToDisc}
- Spherical compatibility at `u`: every eigenform of any weight on the standard definite unitary group of rank `a` over `E` has an attached representation, and if it is spherical at `u`, every representation attached to its Hecke polynomials meets the local conditions at every place of `Ω` over `u`. {lean New.GaloisRep.SphericalCompat}
- Places apart: for `z` above `ℓ` over a split prime of `ℚ(√−D)` prime to `D`, and any places `y`, `u`, there are a place `x` over the same prime, induced by an `ℓ`-adic embedding, with `x` and its conjugate different from `y` and `u`. {lean New.GaloisRep.exists_place_apart}
- Through the places-apart lemma, their infinite place: the complex embedding belonging to that `ℓ`-adic embedding induces `x` or its conjugate, and neither `u` nor its conjugate. {lean New.GaloisRep.IsPlaceApart}
- A cuspidal type: at a finite place `v`, some character `ϑ` of the matrices `≡ 1` modulo `v` is nontrivial on every unipotent radical and trivial on the matrices `≡ 1` modulo `v²`. {lean New.Variety.exists_isCuspidalType}
- A level of that type: for split `v` and `x`, `x` and its conjugate different from `v`, an open subgroup `H`, and a character `ϑ` trivial on the matrices `≡ 1` modulo `v²`, there are a level `K`, a character `χ` of `K` that is `ϑ` at `v`, and a finite set `U` of places containing `v` and avoiding `x` and its conjugate. {lean New.GaloisRep.exists_isTypeLevel}
- Its properties: `χ` is trivial near `1`; an element of `K` that is `1` at `v` and at `x` lies in `H` and is killed by `χ`; a place apart from `v`, `x` and their conjugates where `H` contains the integral points is off `U` with its conjugate. {lean New.GaloisRep.IsTypeLevel}
- Hecke operators that contract: for a place `w` with `w` different from its conjugate and each `j`, an operator `T` not increasing sup norms and a constant `b ≠ 0` (`b = −1` if `w` is prime to `ℓ`) with `T F = b · ι(coefficient j of X) · F` for the model `F` of a form with Hecke polynomial `X` at `w`, read through a matrix that intertwines the weights at `w`. {lean New.GaloisRep.exists_padicModel_hecke_contraction}
- Approximation of a form: for a level `K` with a character `χ` trivial near `1`, let a form be fixed, and `χ` be `1`, at each element of `K` whose components over a set `T` of infinite places are `1`. {lean New.padicModel_mem_uniformClosure}
- Its conclusion, for that form and level: its `ℓ`-adic model is a uniform limit of combinations of models of forms of type `χ` whose weights equal its own off `T` and are free on `T`, read through matrices that intertwine the weights. {lean New.padicModel_mem_uniformClosure}
- Spanning by eigenforms: the forms of type `χ` and a weight `μ` are spanned by those that are Hecke eigenforms off `U`. {lean New.GaloisRep.IsTypeLevel.levelSpace_le_span}
- The seed representations: for such an eigenform `g` of type `χ` with polynomials `Q` off `U`, with weight equal to the given weight at the infinite places inducing `u` or its conjugate and free at the others, some continuous `r` has characteristic polynomials `Q` at most Frobenius elements. {lean New.GaloisRep.exists_rep_of_free_weight}
- Its local clause: if `u` and its conjugate are off `U`, that `r` is spherical above `u` with the jumps of the given weight. {lean New.GaloisRep.exists_rep_of_free_weight}
- From a limit to a monoid: if `f ≠ 0` is a uniform limit of combinations from a set `S`, there are an approximating monoid `N` (next line) and members `y(η, i)` of `S` such that `N` contains `(t, φ)` whenever a norm-contracting operator has eigenvalue `t` on `f` and `φ(η, i)` on each `y(η, i)`. {lean New.exists_isApproximatingMonoid_of_mem_uniformClosure}
- Through the limit-to-monoid lemma, the approximating monoid: a closed monoid `N` of pairs `(t, φ)`, with coefficients `c(η, i)` such that `Σ_i c(η, i) φ(η, i)` tends to `t` as `η → 0`, uniformly on `N`. {lean New.IsApproximatingMonoid}
- An attached limit: for continuous `r_i` with characteristic polynomials `Q_i` at most Frobenius elements, if `N` contains, at split places prime to `ℓ` off `U` with their conjugates, the negated pairs of Hecke coefficients of `f` and of the `Q_i`, then some `R` is attached to the polynomials of `f`, and `N` contains the pairs of traces of `R` and of the `r_i`. {lean New.GaloisRep.exists_attached_of_coeff_mem}
- Same trace: two representations attached to one system have the same trace at the same element of `Gal(Ω/E)`. {lean New.GaloisRep.Attached.trace_eq}
- Local conditions in the limit: for `f ≠ 0` and continuous `r_i`, if `N` contains the pairs of traces of `ρ` and of `r_i` spherical above `u` (with `Q_i` of degree `a` when `u` is split), and a nonzero multiple of each pair of Hecke coefficients at `u`, then the continuous `ρ`, with non-degenerate trace form, is compatible with `f` at every place over `u`. {lean New.GaloisRep.isCompatibleAt_of_isApproximatingMonoid}

## Proof
1. Take an eigenform `f` of weight `κ` with Hecke polynomials `P`. {lean lines 579-580}
2. Take `z` above `ℓ`, with `z = u` if `u` is above `ℓ`. {lean lines 583-587}
3. Over the prime below `z`, take `v` apart from `u`, and `x` apart from `v` and `u`; both are split. {lean lines 588-591}
4. Take a cuspidal type `ϑ` at `v`, and a level `K` of type `ϑ` with character `χ` and finite set `U`, lying in the stabiliser of `f` away from `v` and `x`. {lean lines 593-599}
5. Choose, for each place `y` different from its conjugate and each `j`, the contracting Hecke operator `T` and its constant `b`. {lean lines 603-603}
6. A seed is a common eigenvector of these `T` (off `U`, and at a place above `ℓ` only `u`) with polynomials `Q`, together with a continuous `r` with characteristic polynomials `Q` at most Frobenius elements, spherical above `u` when `u` and its conjugate are off `U`. {lean lines 605-612}
7. The model of `f` is a uniform limit of combinations of seeds. {lean lines 615-634}
   1. The free infinite places are those inducing neither `u` nor its conjugate; an element of `K` that is `1` there is `1` at `v` and at `x`, so it fixes `f` and is killed by `χ`. {lean lines 616-621}
   2. The forms of type `χ` and a weight `μ` as in the approximation are spanned by eigenforms `g` off `U`. {lean lines 623-625}
   3. Each such `g` has a seed representation `r`, and its model is an eigenvector of each `T` with eigenvalue `b · ι(coefficient j of Q)`; if `u` is split, `Q` at `u` has degree `a`. {lean lines 626-634}
8. So there are an approximating monoid `N` and seeds `y_i`, with representations `r_i` and polynomials `Q_i`, such that `N` contains the pairs of eigenvalues of each `T` on `f` and on the `y_i`. {lean lines 637-644}
9. At a place prime to `ℓ`, `b = −1`, so `N` contains the negated pairs of Hecke coefficients. {lean lines 646-650}
10. Existence: some `R` is attached to `P`, and `N` contains the pairs of traces of `R` and of the `r_i`. {lean lines 651-654}
11. Local conditions: let `ρ` be attached to `P` and `f` be spherical at `u`. {lean lines 654-667}
   1. Since `f` is spherical at `u`, and `u` is apart from `v` and `x` up to conjugation, `u` and its conjugate are off `U`. {lean lines 655-657}
   2. If `u` is split, `N` contains `b` times each pair of Hecke coefficients at `u`, with `b ≠ 0`. {lean lines 658-662}
   3. `ρ` has the trace of `R`, so `N` contains the pairs of traces of `ρ` and of the `r_i`, and the local conditions pass to `ρ` at every place over `u`. {lean lines 663-667}

## About this proof
The split case of spherical compatibility says that, over a CM field with a primitive 5040th root of unity that contains `ℚ(√−D)`, `D ≡ 3` modulo `4`, and in odd rank `a`, every eigenform on the standard definite unitary group has an attached `ℓ`-adic Galois representation when `u` and every place above `ℓ` lie over split primes of `ℚ(√−D)` prime to `D`. At a place `u` where the form is spherical, every attached representation is good, has the jumps of the weight and, at a split `u`, is killed by the Hecke polynomial on Frobenius. The proof is an `ℓ`-adic limit. It approximates the model of the form by combinations of models of forms that have a cuspidal type at a place `v` above `ℓ` and free weights away from `u`. These have representations, from the seed result. Contracting Hecke operators turn the approximation into an approximating monoid of eigenvalue pairs. The limit of their traces is the trace of an attached representation, and the local conditions at `u` pass to the limit. The depth is in the seed representations, which carry almost all of the weight.

## Not opened
- The proof of the seed representations (it rests on the representations attached to forms of a cuspidal type).
- The proofs of the approximation of a form, of the approximating monoid, and of the attached limit (pseudocharacters).
- The construction of the contracting Hecke operators and of the level of a given type.
- What "good" means at a place (unramified or crystalline) beyond these words, and the jumps of a weight.
