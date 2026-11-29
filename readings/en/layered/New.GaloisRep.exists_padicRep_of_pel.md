## What this proof uses
- Standing assumptions: a prime `ℓ` with an isomorphism `ι` from `ℂ` to the algebraic closure of `ℚ_ℓ`; a CM field `E` with a base place and a fixed embedding in `ℂ`, containing a primitive 5040th root of unity and `ℚ(√−d)`, with `d ≡ 3` modulo `4`; `Ω` an algebraic closure of `E`.
- The PEL datum: `D` of nonzero rank, with neat level, `β = (1 + √−d)/2`, and good at every place safe for its level; `v` a place safe for the level. {lean New.PEL} {lean New.PEL.IsGoodAt} {lean New.Variety.IsNeat}
- The eigenvalues and the jumps: `θ` a system of numbers at the safe places, and `J` nonnegative integers, each occurring in weight for `θ` with the parameter `ν + 1`. {lean New.Variety.OccursInWeight}
- Neat levels: a level is neat if it is nonzero and every rational element that, conjugated by a signed frame, lies in the level and fixes the frame's form is `1`. {lean New.Variety.IsNeat}
- Safe places: a place `w` is safe for a level if the prime of `ℚ(√−d)` below it splits and is prime to `d`, and the level lies neither in `w` nor in any place above the conjugate prime. {lean New.Variety.IsSafe}
- Spherical above a place, with a relation `R`: at every place `A` of `Ω` over `w`, `ρ` is good, its jump multiplicities are related by `R` to those given, and the polynomial kills every geometric Frobenius at `A`. {lean New.GaloisRep.IsSphericalAbove}
- The relation 'occurs in': a multiplicity that is nonzero in the given jumps is nonzero in those of `ρ`. {lean New.GaloisRep.OccursIn}
- Surviving places: the integers of `E` lying in no place with a property `G` form a monoid that is disjoint from a place `w` exactly when `w` has `G`. {lean New.GaloisRep.disjoint_iInf_primeCompl_iff}
- Facts on localisations and ideals, from Mathlib: the complement of a prime ideal holds no zero divisor; the localisation as a subalgebra; a ring with an ideal neither zero nor the whole ring is not a field; the image of a nonzero ideal is nonzero; maximal ideals of a non-field are nonzero. {lean Ideal.primeCompl_le_nonZeroDivisors} {lean Localization.subalgebra} {lean Ring.not_isField_of_ne_of_ne} {lean Ideal.map_ne_bot_of_ne_bot} {lean Ideal.bot_lt_of_maximal}
- Facts on ideals of a localisation, from Mathlib: an ideal maps to a proper ideal exactly when it is disjoint from the monoid; a nonzero prime contracts to a nonzero prime; a proper ideal contracts to one disjoint from the monoid. {lean IsLocalization.map_algebraMap_ne_top_iff_disjoint} {lean IsLocalization.bot_lt_under_prime} {lean IsLocalization.disjoint_under_iff}
- The universal family: let `R` be the localisation of the integers of `E` at a monoid of non-zero-divisors, and let `D` be good at the contraction of every maximal ideal of `R`. Then a universal family for `D` over `R` exists. {lean New.Variety.ThetaNull.nonempty_universalFamily}
- The model: for a universal family over `R`, a neat level, `β = (1 + √−d)/2`, `D` good at every safe place, and `ν ≠ 0`, there is a model over `R` (a tower of Kuga–Sato varieties) at the level of `D`, in weight `ν`. {lean New.Variety.exists_model}
- The Galois representation of a model: let `R` be the localisation at a monoid `M` that lies outside every safe place, at a neat level, and let `J` be nonnegative integers each occurring in weight for `θ` with the parameter equal to the model's weight. {lean New.Variety.Model.exists_galois_rep}
- Its conclusion: some continuous `ℓ`-adic `ρ` is spherical above every safe place `w`, with the members of `J` occurring among its jumps at the embedding of `E` in `ℂ` and no condition at the others, and the Hecke polynomial of `ι θ(w)` killing geometric Frobenius. {lean New.Variety.Model.exists_galois_rep}

## Proof
1. The base ring: let `M` be the integers of `E` lying in no safe place, and `R` the localisation of the integers of `E` at `M`. {lean lines 529-534}
   1. A place is disjoint from `M` exactly when it is safe. {lean lines 530-531}
   2. `M` lies in the complement of the safe place `v`, so it holds no zero divisor, and `R` is the localisation as a subalgebra of `E`. {lean lines 532-534}
2. Every maximal ideal of `R` lies over a safe place, where `D` is good. {lean lines 537-541}
   1. `R` is not a field: the ideal of `v` maps to a nonzero ideal of `R`, and, since `v` is safe, it is disjoint from `M`, so its image is proper. {lean lines 537-538}
   2. So a maximal ideal of `R` is nonzero; it contracts to a nonzero prime of the integers of `E` that is disjoint from `M`, a safe place, where `D` is good. {lean lines 539-541}
3. A universal family for `D` over `R` gives a model over `R` at the neat level of `D`, in weight `ν + 1`. {lean lines 542-543}
4. The model's weight is `ν + 1`, the parameter with which the members of `J` occur for `θ`; so the Galois representation of the model, for `θ` and `J`, is spherical above every safe place as stated. {lean lines 544-544}

## About this proof
The PEL representation says that, for PEL data with neat level, `β = (1 + √−d)/2`, good at the places safe for the level, a safe place `v`, and nonnegative integers `J` each occurring in weight for a system `θ` with the parameter `ν + 1`, some continuous `ℓ`-adic representation is spherical above every safe place. The members of `J` occur among its jumps at the embedding of `E` in `ℂ`, and the Hecke polynomial of `ι θ(w)` kills its geometric Frobenius elements. The proof builds the ring over which the model lives: the integers of `E` with every non-safe place inverted. Its maximal ideals are exactly the safe places, where the PEL datum is good. A universal family over that ring gives a model, a tower of Kuga–Sato varieties, and the representation is the one its cohomology gives for `θ`. All the depth is in the existence of the model and in the Galois representation of its cohomology; this proof only chooses the base ring.

## Not opened
- The proof of the Galois representation of a model (the cohomology of the Kuga–Sato tower and the eigenspace for `θ`).
- The proofs of the existence of the model and of the universal family.
- What "good" means at a place for a PEL datum, and for a representation (unramified or crystalline), beyond these words.
