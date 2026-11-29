## What this proof uses
- Standing assumptions: a prime `ℓ` with an isomorphism `ι` from `ℂ` to the algebraic closure of `ℚ_ℓ`; a CM field `E` containing a primitive 5040th root of unity; an odd rank `a`; a finite place `w` of `E`; `Ω` an algebraic closure of `E`.
- Attached representations: an `ℓ`-adic representation `ρ` of a group `H`, read in `Gal(Ω/E)` through an open map, is attached to a system `P` of complex polynomials on the finite places if it is continuous with non-degenerate trace form and its characteristic polynomials are `ℓ`-adically close to `P` at most Frobenius elements. {lean New.GaloisRep.Attached}
- The local conditions at a place `A` of `Ω` over `w`: `r` is good (unramified or crystalline) at `A`, has the Hodge–Tate jumps of the weight in rank `a`, and, if `w` is split, each Hecke polynomial of `f` at `w` kills the geometric Frobenius elements at `A`. {lean New.GaloisRep.IsCompatibleAt}
- Spherical compatibility at `w`: every eigenform of any weight on the standard definite unitary group of rank `a` over `E` has an attached representation, and if it is spherical at `w`, every representation attached to its Hecke polynomials meets the local conditions at every place of `Ω` over `w`. {lean New.GaloisRep.SphericalCompat}
- A finite level: an open subgroup contains all integral points trivial at some finite set `S` of places. {lean New.exists_inf_trivialOn_le}
- Quadratic steps: for `n ≠ 0` there are a character `χ` of `Gal(Ω/E)` and `D ≡ 3` modulo `4` whose step field `E'` contains `ℚ(√−D)`, is a step, and whose places dividing `n` lie over primes of `ℚ(√−D)` that split and are prime to `D`. {lean New.GaloisRep.exists_isStep_hasQuadSubfield}
- Their generation clause: the kernel of the step, with the inertia groups at the small places prime to `n`, meets every coset of `Gal(Ω/E)`. {lean New.GaloisRep.exists_isStep_hasQuadSubfield}
- Their local clause: at a place `A` of `Ω` over a place of `E` dividing `n`, the decomposition group lies in the kernel of the symmetrised character, `χ` and its symmetrisation kill inertia, and they kill decomposition if the place is split. {lean New.GaloisRep.exists_isStep_hasQuadSubfield}
- Weak base change: for a step `E'/E` and a nonzero form `f` of weight `κ` over `E`, some eigenform over `E'` of the pulled-back weight is a weak base change of `f` with empty exceptional set. {lean New.GaloisRep.exists_weak_baseChange}
- Its spherical clause: at a place `w` unramified in the step where `f` is spherical, the base change is spherical at every place above `w`. {lean New.IsWeakBaseChange}
- An unramified step: if the symmetrised character kills the decomposition group at `A` and `χ` kills inertia, the step is unramified at the place below `A`. {lean New.GaloisRep.isStepUnramifiedAt_of_decompGroup_le}
- The split case: if `E` also contains `ℚ(√−D)`, `D ≡ 3` modulo `4`, and a place `u` and every place above `ℓ` lie over split primes of `ℚ(√−D)`, then spherical compatibility holds at `u`. {lean New.GaloisRep.sphericalCompat_of_split}
- Restriction to a step: if `F` over `E'` is a weak base change of `f` and `r'` is attached to its polynomials, then `r'` restricted to `Gal(Ω/E') ∩ ker χ` is attached to the polynomials of `f`. {lean New.IsWeakBaseChange.attached_comp_stepKerInclusion}
- Gluing: let `ρ_0` on a normal subgroup `N_0` and `ρ_T` on open normal subgroups `N_T` be attached to one system; under the two conditions below, a representation of `Gal(Ω/E)` is attached to that system. {lean New.GaloisRep.exists_attached_of_open_subgroups}
- Its conditions: every subgroup containing some set `I` meets every coset of `N_0`, and the conjugates of `I` lie in every `N_T` and are killed by every `ρ_T`; and every Frobenius at a place of prime norm lies in some `N_T`. {lean New.GaloisRep.exists_attached_of_open_subgroups}
- Descent of the local conditions: let `F` be a weak base change of `f` off a set `Z`, both eigenforms, with `r'` attached to the polynomials of `F` and `r` to those of `f`. {lean New.IsWeakBaseChange.isCompatibleAt_of_attached}
- Its conclusion, in that setting: for `A` over a place `w` outside `Z` and its conjugate, if the step's character and its symmetrisation kill inertia at `A`, and decomposition when `w` is split, compatibility for the base change at a place above `w` gives compatibility for `f` at `w`. {lean New.IsWeakBaseChange.isCompatibleAt_of_attached}

## Proof
1. Take an eigenform `f` of weight `κ` with Hecke polynomials `P`; it is fixed by the integral points trivial at a finite set `S` of places. {lean lines 426-428}
2. For each `T`, put `n(T) = ℓ · (T + q_w + max_S q)!`: it is divisible by `ℓ`, by `w`, by the places of `S` and by every place of norm at most `T`. {lean lines 431-437}
3. For each `T`, take a quadratic step `E_T ⊇ ℚ(√−D_T)` for `n(T)`, and a weak base change `F_T` of `f` to `E_T`, an eigenform with polynomials `P'_T`. {lean lines 442-459}
4. Since `ℓ` divides `n(T)`, the split case applies to `E_T` at every place above a place dividing `n(T)`; so, applied above `w`, it gives `P'_T` an attached `r_T`. {lean lines 464-476}
5. At a place dividing `n(T)` where `f` is spherical, the step is unramified and `F_T` is spherical, so `r_T` meets the local conditions for `F_T` there. {lean lines 478-487}
6. Restricted to `Gal(Ω/E_T) ∩ ker χ_T`, each `r_T` is attached to `P`. {lean lines 489-490}
7. Existence: gluing the restriction of `r_0` with those of the `r_(T+m)` gives a representation of `Gal(Ω/E)` attached to `P`. {lean lines 491-511}
   1. A small place `x` prime to `n(0)` and its conjugate are off `S`, so `f` is spherical at `x`; `x` is prime to `ℓ` and divides `n(T + m)`. By step 5, `r_(T+m)` is good, so unramified, at `x` and kills inertia there; by the local clause that inertia lies in the step's subgroup. {lean lines 498-508}
   2. A place `y` of prime norm is split and divides `n(q_y + m)`, so its Frobenius lies in that step's subgroup. {lean lines 509-511}
8. Local conditions at `w`: for `r` attached to `P` and `f` spherical at `w`, they descend from step `0`, where the step kills inertia and, if `w` is split, decomposition at `w`. {lean lines 512-515}

## About this proof
Spherical compatibility in odd rank says that, over a CM field with a primitive 5040th root of unity, every eigenform on the standard definite unitary group of odd rank `a` has an attached `ℓ`-adic Galois representation, and that at a place `w` where the form is spherical, every attached representation is good, has the right Hodge–Tate jumps and, at a split `w`, is killed by the Hecke polynomial on Frobenius. The proof reduces to the split case by quadratic steps. For each `T` it takes a step that makes ℓ and every place of norm at most `T` split over an imaginary quadratic field, base-changes the form there, and uses the split case to get a representation `r_T`. Their restrictions to open subgroups are all attached to `P`, and they glue to one representation of `Gal(Ω/E)`. The local conditions at `w` come down from step `0`. The depth is in the split case and in the gluing (which rests on Chebotarev).

## Not opened
- The proof of the split case.
- The proof of the gluing lemma (and the Chebotarev density it uses).
- The construction of the quadratic steps and of the weak base change.
- What "good" means at a place (unramified or crystalline) beyond these words, and the Hodge–Tate jumps of a weight.
