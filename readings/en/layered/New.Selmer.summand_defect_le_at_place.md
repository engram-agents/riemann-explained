## What this proof uses
- Standing assumptions: data `D`, with rank bound `r_D`, character bound `t_D` and two level primes; a prime `ℓ`, with the fixed identification of `ℚ̄_ℓ` with `ℂ`; a group `Γ` with a topology, over `G_ℓ = Gal(ℚ̄_ℓ/ℚ_ℓ)` through `toGp`; an embedding `e` of the field `E` of `D` into `ℚ̄_ℓ`; numbers `r`, `t`; multisets `J σ` of integers, one for each complex embedding `σ` of `E`.
- The hypotheses: the `J σ` are the weights of a main summand of rank `r`, `1 ≤ r ≤ r_D`, with a string of length `t ≤ t_D` (each weight low or near a lift weight, few small, few negative), and `Γ` is a completion group: `toGp` embeds it openly onto the elements of `G_ℓ` that fix every element of `e(E)`. {lean New.Selmer.IsMainSummandWeights} {lean New.Selmer.IsCompletionGroup}
- The conclusion: over every large coefficient ring `O`, for every family of lattices `L c` (`c` empty or `c < t`), filter `F` on `Γ`, conditions `K s` on polynomials over `O` and sets `U γ`: if the class hypothesis of the next line and the jump and rank conditions of the line after it hold, then the bound below holds.
- The class hypothesis: the class is crystalline, with no condition on inertia (`F = ⊤` and `K = ⊥`), or tame: `ℓ` is a level prime and, for each `s` in inertia (`IsWeilPair (toGp s) 0`), `K s` holds for `X ^ e' - 1`, `e'` the lcm of the `ℓ ^ a - 1` for `1 ≤ a ≤ r_D`, and for some monic polynomial over `ℤ_ℓ` of degree at most `(r_D + t_D) r_D` (`IsTameType`).
- The jumps and the rank: each jump in the finite set `U γ` of integers, one for each map `γ : O → ℂ_ℓ` over `ℤ_ℓ`, is a jump of some `L c`; `L` of the empty index has, at the embedding `a ↦ g a` of `O` given by `g ∈ G_ℓ`, the jumps `J σ`, `σ = complexEmbeddingOf e g`, and rank `r`; `L c`, `c < t`, has the single jump `c`.
- The bound: for each `c` with `L c` in the class (lattices admissible along `F`, with conditions `K s` on inertia and allowed jumps `U γ`), the defect of the Tate dual of `L c`, normalised so that `O / ℓ` has length `1`, is at most `[G_ℓ : Γ] · rank(L c) · defectBound_ℓ`, divided by `t_D` when `c < t`. {lean New.Selmer.defectBound}
- The summand class: these conditions on the class and the lattices, as one structure. {lean New.Selmer.IsSummandClass}
- The defect bound for a summand class (7.5.68): under the same two hypotheses, over every large `O`, if the class is a summand class for the `L c`, the same bound holds. {lean New.Selmer.normLength_dualDefect_le_of_isSummandClass}

## Proof
1. Over the large `O` of the defect bound for a summand class, the separate hypotheses on the class, the jumps of the main summand, the single jumps of the characters and the rank assemble into a summand class, and that bound applies. {lean lines 665-667}

## About this proof
This is the defect at one place (7.5.69) with the clauses of a summand class written out as separate hypotheses, the form its user, the classes of local lattices (7.3.376), checks place by place. It is pure repackaging: the bound itself, `[G_ℓ : Γ] · rank · defectBound_ℓ` per summand, divided by `t_D` for a character, is the defect bound for a summand class (7.5.68), where the tame case at the level primes and the crystalline case are treated separately.

## Not opened
- The proof of the defect bound for a summand class (7.5.68).
- The definitions of the class `InClass F K U` and of the defect (the length of the crystalline cocycles modulo those orthogonal, under cup products, to the crystalline cocycles of the lattices in the class), beyond the docstring words above; the weights of a main summand and `defectBound_ℓ` beyond their glosses.
