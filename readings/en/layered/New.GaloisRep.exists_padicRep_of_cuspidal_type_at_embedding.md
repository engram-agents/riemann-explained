## What this proof uses
- Standing assumptions: a prime `ℓ` with an isomorphism `ι` from `ℂ` to the algebraic closure of `ℚ_ℓ`; a CM field `E` containing a primitive 5040th root of unity and `ℚ(√−d)`, with `d ≡ 3` modulo `4`; an odd rank `a`; `Ω` an algebraic closure of `E`; a complex embedding `τ₀` of `E`.
- The form and its type: `f` of weight `κ`, spherical off a finite set `S` with Hecke polynomials `P`, and at a place `w₀ ∈ S` over a split prime of `ℚ(√−d)` prime to `d`, the matrices `≡ 1` modulo `w₀` act on `f` by a cuspidal type `χ`. {lean New.IsSphericalOff}
- The places `v` and `w'`: `v` and its conjugate are off `S`, over the prime below `w₀`, and `v` is induced by an `ℓ`-adic embedding `ε`; `w'` lies over a split prime prime to `d`, and over the prime below `w₀` if `w'` is above `ℓ`. {lean New.GaloisRep.IsSplitPrimeToDisc}
- A coefficient system: for an embedding `s₀` of `ℚ(√−d)`, the weight `κ` extends to a representation `ξ` of `GL_a(E)` on which the scalars of `ℚ(√−d)` act through exponents `A` with `A(s₀) = μ`. {lean New.Variety.exists_isCoefficientSystem}
- Its bound: the jumps of `κ` at embeddings over `s₀` are at least `−μ`. {lean New.Variety.exists_isCoefficientSystem}
- Its occurrence clause: let `z` be a jump of `κ` at an embedding `σ` over `s₀`, and take any CM type whose distinguished embedding is `σ` and whose other embeddings are not over `s₀`. {lean New.Variety.exists_isCoefficientSystem}
- Its conclusion, for that CM type: the eigenvalues of every test eigenform (test eigenforms: below) of `ξ` at a neat level occur in weight `z + μ`, with the parameter `N + 1`. {lean New.Variety.exists_isCoefficientSystem}
- The coefficient-system structure: the four lines above and this one state the five fields of one structure, the fifth being that `ξ y` is the action of `ȳ` in weight `κ` for unitary `y`; its occurrence field speaks of test eigenforms. {lean New.Variety.IsCoefficientSystem}
- Through the coefficient-system structure, test eigenforms: a test eigenform of level `𝔑` with eigenvalues `θ` is a form on the definite frames with coefficients in `ξ`, a test vector at some two split places for some type, and an eigenvector of the Hecke operators at the safe places with eigenvalues `θ`. {lean New.Variety.IsTestEigenform}
- PEL data: for an embedding `σ` of `E` and a finite set `B` of places, some CM type `Ψ` has distinguished embedding `σ` and other embeddings different from `σ` on `ℚ(√−d)`. {lean New.Variety.exists_pel}
- Its levels: some `N ≠ 0` in no place of `B` is such that every nonzero level divisible by `N` carries PEL data of rank `a` with `β = (1 + √−d)/2`, good at every place safe for the level. {lean New.Variety.exists_pel}
- Neat levels: for all but finitely many places `w`, every nonzero level in `w` is neat. {lean New.Variety.eventually_isNeat}
- Places of prime norm: a number field has infinitely many finite places whose norm is prime. {lean New.frequently_prime_q}
- Prime norm: if `E` contains a primitive 5040th root of unity, a finite place whose norm is prime is split. {lean New.isSplit_of_q_prime}
- Almost all places: for a finite set `S` and a nonzero number `n`, all but finitely many places `w` have `w` and its conjugate off `S` and do not contain `n`. {lean New.GaloisRep.eventually_notMem_star_notMem}
- The chosen set: `w₁` together with the places of `S` and their conjugates for which the conjugate of the prime below is neither the prime below `w₀` nor the prime below `w'`. {lean New.GaloisRep.levelPlaces}
- The covering: if `w₀` and `w'` lie over split primes prime to `d` (`w'` over the prime below `w₀` if above `ℓ`), and `v`, induced by `ε`, and its conjugate are off `S` over the prime below `w₀`, then each place of `S` and `w₁`, or its conjugate, is in the chosen set. {lean New.GaloisRep.mem_or_star_mem_insert_filter_of_isSplitPrimeToDisc}
- Prime norm and the quadratic field: a place of prime norm not containing `d` lies over a prime of `ℚ(√−d)` that splits and is prime to `d`. {lean New.GaloisRep.isSplitPrimeToDisc_below_of_prime_norm}
- Safe places: a place `w` is safe for a level if the prime of `ℚ(√−d)` below it splits and is prime to `d`, and the level lies neither in `w` nor in any place above the conjugate prime. {lean New.Variety.IsSafe}
- Most Frobenius data: if a property holds at almost all places and, at the place of each Frobenius datum, implies a property of the datum, that property holds for most Frobenius data. {lean New.eventually_mostFrobenii}
- Spherical above a place, with a relation `R`: at every place `A` of `Ω` over `w`, `ρ` is good, its jump multiplicities are related by `R` to those given, and the polynomial kills every geometric Frobenius at `A`. {lean New.GaloisRep.IsSphericalAbove}
- The relation 'occurs in': a multiplicity that is nonzero in the given jumps is nonzero in those of `ρ`. {lean New.GaloisRep.OccursIn}
- A level in the stabiliser: let `f` have an open stabiliser and be fixed by the integral points trivial at `S`, with `w₀ ∈ S`, and let each place of `S` and `w₁`, or its conjugate, be in the chosen set. {lean New.GaloisRep.exists_levelGU_le_rightStabilizer}
- Its level: some multiple of `N` lies exactly in the places containing `N` and those of the chosen set; its points fix `f`, are `≡ 1` modulo `w₀` and are pro-Iwahori at `w₁`. {lean New.GaloisRep.exists_levelGU_le_rightStabilizer}
- Which places are safe, the setting: a level lies exactly in the places containing `N` and those of the chosen set, `N` is prime to `w₀` and `w'`, `w₁` is split and far from `w'`, `S` and `N`, `w₀ ∈ S`, and `w₀`, `w'` and `v` are placed as above. {lean New.GaloisRep.isSafe_and_mem_of_mem_iff}
- Its conclusion: for such a level, `v` is safe, and so is `w'` if `w'` and its conjugate are off `S`; the level is not in the conjugate of `w₀`, and lies in `w₁` but not in its conjugate. {lean New.GaloisRep.isSafe_and_mem_of_mem_iff}
- What a safe place avoids: let a level lie exactly in the places containing `N` and those of the chosen set, with the covering, `w₀ ∈ S`, and the level not in the conjugate of `w₀`, in `w₁` and not in the conjugate of `w₁`. {lean New.GaloisRep.mem_and_notMem_of_isSafe}
- Its conclusion, for that level: a place safe for it is off `S` with its conjugate, and the level lies in `w₀`. {lean New.GaloisRep.mem_and_notMem_of_isSafe}
- Unitary matrices through the coefficient system: for `f` a form of weight `κ`, if `ξ(y)` is the action of `ȳ` in the weight `κ` for each unitary `y`, every rational unitary `y` acts on `f` through `ξ(y)`, by a left translation. {lean New.GaloisRep.exists_apply_mul_eq_of_mem_unitary}
- A form on the definite frames: for `f ≠ 0` invariant at a neat level, on which rational unitary matrices act through `ξ`, with a split `w₀` whose conjugate does not contain the level, some nonzero `ψ` on the definite frames has a central character `ω`. {lean New.GaloisRep.exists_central_eigenform}
- Its translates: at each split `w` whose conjugate does not contain the level, the translates of `ψ` are the images of those of `f` under one linear map. {lean New.GaloisRep.exists_central_eigenform}
- A test vector at two distinct split places `w₀` and `w₁`: nonzero; at `w₀` the level lies in the type's group, which lies in the maximal compact subgroup there, the level is not in the conjugate of `w₀`, and the group acts on the vector by the cuspidal type `χ`. {lean New.Variety.IsTestVector}
- Its clause at `w₁`: the level lies in `w₁` and not in its conjugate, its part at `w₁` is pro-Iwahori, and the maximal compact subgroup at `w₁` fixes the vector. {lean New.Variety.IsTestVector}
- The central character: for a nonzero level and a nonzero `ψ` in its definite forms with central character `ω`, if the scalars of `ℚ(√−d)` act in `ξ` through the exponents `A`, then `(ω, A)` is an algebraic Hecke character of `ℚ(√−d)`. {lean New.GaloisRep.centralChar_mem_algHeckeChars_and_charUnramifiedAt}
- Its unramified clause, in that setting: the base change of `(ω, A)` to `E` is unramified at every place safe for the level. {lean New.GaloisRep.centralChar_mem_algHeckeChars_and_charUnramifiedAt}
- Eigenvalues of `ψ`, the setting: `ψ`, in the definite forms, has central character `ω`, and at each split place one linear map carries `f` to `ψ` and its translates to those of `ψ`; `f` has eigenvalues `t(w, j)` at the safe places. {lean New.GaloisRep.asAlgebraHom_heckeSum_eq_smul}
- Its conclusion: at a safe place `w`, the `j`-th Hecke operator acts on `ψ` by `t(w, j)` times `ω` of the inverse of the `j`-th power of the uniformiser's norm (the norm to `ℚ(√−d)` of the idele that is the chosen uniformiser at `w` and `1` elsewhere). {lean New.GaloisRep.asAlgebraHom_heckeSum_eq_smul}
- Occurring in a weight, with a parameter `n`: `θ` occurs in weight `h` if, for every combination `p` of words in the Hecke operators with `p(θ) = 1`, some `b · p` is not null for `n` in weight `h`. {lean New.Variety.OccursInWeight}
- The PEL representation: for PEL data with neat level, `β = (1 + √−d)/2`, good at the safe places, a safe `v`, and nonnegative integers `J` each occurring in weight for `θ` with the parameter `ν + 1` (here `ν` is the `N` of the coefficient system), some continuous `ρ` is spherical above every safe place. {lean New.GaloisRep.exists_padicRep_of_pel}
- Its local clause: there the members of `J` occur among the jumps of `ρ` at the embedding of `E` in `ℂ` given by the PEL datum (the distinguished embedding of its CM type, here `τ₀`), with no condition at the others, and the Hecke polynomial of `ι θ(w)` kills the geometric Frobenius elements. {lean New.GaloisRep.exists_padicRep_of_pel}
- Twist by a Hecke character: for an algebraic Hecke character `ω` of type `n` and continuous `ρ`, some continuous `ρ'` is spherical, with jumps `J(τ) − n_τ` and the polynomial of the `ι t_j`, wherever `ρ` is spherical with jumps `J` and the polynomial of the `ι(t_j c^(−j))`, `c = ω(ϖ_w)`. {lean New.Variety.exists_twist_algHeckeChar}
- Its places: for one integer `d` fixed in advance, this holds at every finite place `w` where `ω` is unramified and `n_σ = d` for all `σ` with `ι σ` inducing `w` (here `d = μ`). {lean New.Variety.exists_twist_algHeckeChar}
- Safe away from the far set: for a level lying exactly in the places containing `N` and those of the chosen set, a place over a split prime prime to `d`, whose prime and its conjugate lie below neither `w₁` nor a place of `S`, and prime to `N`, is safe. {lean New.GaloisRep.isSafe_of_notMem_image_below}
- The restriction to `ℚ(√−d)`: an embedding of `E` inducing a safe place restricts on `ℚ(√−d)` to the embedding given by `ε`, when the level lies in `w₀` and `v` lies over the prime below `w₀`. {lean New.GaloisRep.comp_algebraMap_eq_of_isSafe}

## Proof
1. Let `s₀` be the restriction of `ι⁻¹ ε` to `ℚ(√−d)`; take a coefficient system `ξ` for `κ` with central exponent `μ` at `s₀`. {lean lines 706-712}
2. Take a CM type `Ψ` with distinguished embedding `τ₀` and other embeddings different from `τ₀` on `ℚ(√−d)`, and `N`, in neither `w₀` nor `w'`, such that every nonzero level divisible by `N` carries PEL data. {lean lines 716-716}
3. Take a split place `w₁` of prime norm, off `S` with its conjugate, whose prime and its conjugate lie below neither `w'` nor a place of `S`, prime to `N`, such that every nonzero level lying in `w₁` is neat. {lean lines 718-725}
4. A level `𝔑` and its PEL datum `D`. {lean lines 728-745}
   1. The places of `S` and `w₁` are covered by the chosen set, so a multiple `𝔑` of `N` has points that fix `f`, are `≡ 1` modulo `w₀` and are pro-Iwahori at `w₁`. {lean lines 728-731}
   2. For `𝔑`, `v` is safe, and so is `w'` if `w'` and its conjugate are off `S`; a safe place is off `S` with its conjugate. {lean lines 734-737}
   3. At each safe place `f` has the Hecke polynomial `P(w)`, with eigenvalues `t(w, j)`; `𝔑` lies in `w₁`, so it is neat. {lean lines 739-743}
   4. The PEL datum `D` is taken at the level `𝔑`, from the data of step 2. {lean lines 744-745}
5. The form `ψ` on the definite frames. {lean lines 748-773}
   1. Rational unitary matrices act on `f` through `ξ`; so some nonzero `ψ` has a central character `ω`, and one linear map carries `f` to `ψ` and its translates to those of `ψ`. {lean lines 748-753}
   2. `ψ` is a test vector: of the cuspidal type `χ` at `w₀`, and spherical at `w₁`, where `f` is spherical. {lean lines 754-770}
   3. `ω` is an algebraic Hecke character, and its base change is unramified at the safe places. {lean lines 772-773}
6. The eigenvalues and the jumps. {lean lines 775-786}
   1. At a safe place `w`, `ψ` has the eigenvalues `θ(w, j) = t(w, j) · ω(N_w)^(−j)`, `N_w` the norm of the uniformiser at `w`. {lean lines 775-778}
   2. Let `J` be the jumps of `κ` at `τ₀` shifted by `μ` if `τ₀` restricts to `s₀`, and empty otherwise; each member is nonnegative and occurs in weight for `θ`, by the occurrence clause, since the other embeddings of `Ψ` differ from `τ₀` on `ℚ(√−d)`. {lean lines 780-786}
7. The cohomology of the PEL model gives a continuous `ρ`, spherical above every safe place, with the members of `J` occurring among its jumps and the polynomial of `ι θ` killing Frobenius. {lean lines 788-790}
8. The twist. {lean lines 792-811}
   1. Twisting `ρ` by the base change of `ω` gives a continuous `ρ'`. {lean lines 792-792}
   2. The places of most Frobenius data are safe (of prime norm and not containing `d`, their prime splits and is prime to `d`, and lies off the far set), and so are `v` and, when off `S`, `w'`. {lean lines 794-798}
   3. An embedding inducing a safe place restricts to `s₀`, so the type `μ` of the twist cancels the shift in `J`: `ρ'` is spherical there with the jumps of `κ` at `τ₀` occurring and `ι P` killing Frobenius. {lean lines 799-811}

## About this proof
The representation for one embedding says that, under the hypotheses of the representations of a cuspidal type other than the free jumps, for each complex embedding `τ₀` of `E` some continuous `ℓ`-adic representation is spherical above the places of most Frobenius data, above `v`, and above `w'` when `w'` and its conjugate are off `S`. There the jumps of `κ` at `τ₀` occur among its jumps, with no condition at the other embeddings, and `ι P` kills its Frobenius elements. The proof carries the form to a Shimura variety of PEL type built for `τ₀`. It extends the weight to a coefficient system, chooses PEL data and a neat level fixing the form, and moves the form to the definite frames, where it has a central character `ω` and is a test vector of the cuspidal type. The cohomology of the PEL model gives a representation with the eigenvalues twisted by `ω`. A twist by the base change of `ω` removes both the factor and the shift of the jumps. The depth is in the PEL representation, and in the occurrence of the eigenvalues in the right weight.

## Not opened
- The proof of the PEL representation (the cohomology of the PEL model and its integral structure).
- The proofs of the coefficient system and its occurrence clause (a comparison of traces), and of the existence of PEL data.
- The construction of the form on the definite frames and of the level.
- The proof of the twist by a Hecke character.
- What "good" means at a place (unramified or crystalline) beyond these words, and the jumps of a weight.
