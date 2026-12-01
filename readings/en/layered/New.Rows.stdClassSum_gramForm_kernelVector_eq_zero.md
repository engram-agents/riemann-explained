## What this proof uses
- Standing assumptions: a descent pair `O` of a hermitian space `W` on the index set `r` and the definite space `I_n`, with level places `O.places`; an archimedean parameter `l₀` on `W`; a splitting `ε` of `I_n` as `I_m ⊕ I_l`; a weight `ν` on `I_l`; a character `b` of `U(1)(𝔸)`; a point `g` of `U(W)`. {lean New.Rows.kernelVector} {lean New.U.block}
- The data at the level: a modulus `𝔪` whose places lie in `O.places`, a function `Ψ` on the `l × r` matrices modulo `𝔪`, a finite point `h₁` of `U(I_m)`, a finite point `ξ` of `U(I_n)` supported on `O.places`, and a level `K` of the finite points of `U(I_l)`. {lean New.Modulus.places} {lean New.IsLevel}
- The hypotheses on the pair: `l₀` corresponds to the parameter on `I_n`; the residue characters are nontrivial at the twist places; and `2 #r + 2 #m + 3 < #n`. {lean New.Rows.stdClassSum_gramForm_eq_zero}
- The hypotheses on `Ξ`: the algebraic form `Ξ` on `U(I_n)` is killed by the hyperplane sums at the chosen places, by the theta descent to `W`, and by the Hecke polynomial at `O.liftHeckeRoot w` for a split place `w` off the level places and their conjugates. {lean New.Rows.stdClassSum_gramForm_eq_zero}
- The map `C`: conjugate-linear from vectors of weight `ν` to the values of `Ξ`, and equivariant for the real points of `U(I_l)` in the block, acting by `conjWeylRep`. {lean New.conjWeylRep}
- The level conditions: each `k ∈ K` fixes `Ψ`, that is `Ψ(k̄⁻¹ T) = Ψ(T)` with `k̄` the reduction of `k` modulo `𝔪`, and `ξ⁻¹ (1, k) ξ` fixes `Ξ`. {lean New.Modulus.reductionGL}
- The conclusion (6.3.117): the class sum over `K` of `h ↦ ⟨C(Θ(g, h)), Ξ((h₁, h) ξ)⟩` is `0`, with `Θ` the kernel vector of `Ψ`, `(h₁, h)` the block point and `⟨·,·⟩` the invariant Gram form. {lean New.Rows.stdClassSum_gramForm_kernelVector_eq_zero} {lean New.stdClassSum} {lean New.gramForm}
- The kernel vector (6.2.31): coordinate `j` of `Θ(g, h)` is the conjugate theta kernel of `(W, I_l)` at `(g, h)`, for the characters `O.charW` and `b`, with datum `Ψ` modulo `𝔪` and the basis polynomial `j` of weight `ν`. {lean New.Rows.kernelVector}
- Vanishing of class sums (6.3.116), under the hypotheses above on the pair, `Ξ`, `C`, `ε` and `ξ`: let `ϑ` be a function on the finite points of `U(I_l)` such that for each `j` there are `c_j`, `g_j`, `b_j` and a datum that is the vacuum off `O.places` and their conjugates, with coordinate `j` of `ϑ h` moved by `u⁻¹` equal to `c_j` times the conjugate theta kernel of `(W, I_l)` at `(g_j, u, h)`, for every real point `u` and every `h`. {lean New.Rows.stdClassSum_gramForm_eq_zero} {lean New.Space.projOn}
- Its conclusion: the class sum of `h ↦ ⟨C(ϑ h), Ξ((h₁, h) ξ)⟩` is `0` at every level `K` that fixes this function on the right. {lean New.Rows.stdClassSum_gramForm_eq_zero}
- Vacuum off the modulus: if a set of finite places is disjoint from `S` and its conjugates, a datum named at `S` with the vacuum elsewhere is fixed by the projection to that set. {lean New.Space.projOn_schrodingerOp_vacElem}
- Real points on letters (3.2.158): a real point of the compact `U(I_l)` acts on the Fock vector of a polynomial in letters by substituting into its variables. {lean New.realPairWeil_fockLetters} {lean New.pairWeil_integrated_right}
- The kernel under the level: for `k` in the standard level, the kernel at `h k` is the kernel at `h` with `Ψ` replaced by `y ↦ Ψ(k̄⁻¹ y)` times a character value at `det k`. {lean New.modKernel_mul_stdLevel_right}

## Proof
1. For each `j`, the datum of coordinate `j` is `Ψ` modulo `𝔪` with the Fock vector of the basis polynomial `j`; it is fixed by the projection to the places off `O.places` and their conjugates, as the places of `𝔪` lie in `O.places`. {lean lines 420-426}
2. For a real point `u`, coordinate `j` of `Θ(g, h)` moved by `u⁻¹` is the conjugate theta kernel of that datum at `(g, u, h)`: the real point acts on the polynomial as on the vectors of weight `ν` (3.2.158). {lean lines 427-437}
3. So the vanishing of class sums (6.3.116) applies with `ϑ = Θ(g, ·)`, each `c_j = 1`, `g_j = g` and `b_j = b`, and it remains that `K` fixes the function. {lean lines 438-440}
4. For `k ∈ K`, which lies in the standard level as `K` is a level, the kernel vector at `h k` is that at `h`, as `K` fixes `Ψ` and the character value at `det k` is `1`, and `Ξ((h₁, h k) ξ) = Ξ((h₁, h) ξ)`, as `ξ⁻¹ (1, k) ξ` fixes `Ξ`. {lean lines 441-449}

## About this proof
This is the case of the vanishing of class sums (6.3.116) in which the function is the kernel vector `Θ(g, ·)`. Each coordinate of `Θ` is a conjugate theta kernel whose datum is the vacuum off the level, and the real points act on it through the weight `ν`, so 6.3.116 applies with all its constants `1`. The condition that the level fixes the function then splits into two checks: `K` fixes `Ψ`, which fixes the kernels, and the conjugate of `K` by `ξ` fixes `Ξ`. Its users show that periods against point forms vanish (6.3.123) and that slices of false lifts are orthogonal to theta kernels (6.3.125).

## Not opened
- The proofs of the vanishing of class sums (6.3.116), of the kernel under the level and of the action of real points on letters.
- The definitions of the descent pair, the hyperplane sums, the theta descent, the Hecke polynomial, the class sum and the Gram form, beyond the words above.
