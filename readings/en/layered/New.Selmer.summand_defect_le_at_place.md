## What this proof uses
- Standing assumptions: data `D`, with rank bound `r_D`, character bound `t_D` and level primes `p₀`, `p₁`; a prime `ℓ`; a group `Γ` over `G_ℓ = Gal(ℚ̄_ℓ/ℚ_ℓ)` through `toGp`; an embedding `e` of the field `E` of `D` into `ℚ̄_ℓ`; numbers `r`, `t`; multisets `J σ` of integers, one for each complex embedding `σ` of `E`.
- The hypotheses: the `J σ` are the weights of a main summand of rank `r` with `t` characters, and `Γ` is a completion group: `toGp` embeds it openly onto the elements of `G_ℓ` that fix `e(E)`. {lean New.Selmer.IsMainSummandWeights} {lean New.Selmer.IsCompletionGroup}
- The conclusion: over every large coefficient ring `O`, for all lattices `L c` (`c` empty or `c < t`) and class data `F`, `K`, `U`: if the class hypothesis of the next line holds, each jump in `U γ` is a jump of some `L c`, and the `L c` have the jumps of the line after it, then the bound below holds.
- The class hypothesis: the class is crystalline, with no condition on inertia (`F = ⊤` and `K = ⊥`), or tame: `ℓ` is a level prime and, for each `s` in inertia (`IsWeilPair (𝒥.toGp s) 0`), `K s` holds for `X ^ M - 1`, `M` the lcm of the `ℓ ^ a - 1` for `1 ≤ a ≤ r_D`, and for a monic polynomial over `ℤ_ℓ` of degree at most `(r_D + t_D) r_D` (`IsTameType`).
- The jumps and the rank: `L` of the empty index has rank `r` and, at the embedding of `O` given by `g ∈ G_ℓ`, the jumps `J σ` for `σ` the complex embedding that `g` gives through `e` (`complexEmbeddingOf e g`); `L c`, `c < t`, has the single jump `c`.
- The bound: for each `c` with `L c` in the class, the normalised defect of the Tate dual of `L c` is at most `[G_ℓ : Γ] · rank(L c) · defectBound_ℓ`, divided by `t_D` when `c < t`. {lean New.Selmer.defectBound}
- The summand class: these conditions on the class and the lattices, as one structure. {lean New.Selmer.IsSummandClass}
- The defect bound for a summand class (7.5.68): under the same two hypotheses, over every large `O`, if the class is a summand class for the `L c`, the same bound holds. {lean New.Selmer.normLength_dualDefect_le_of_isSummandClass}

## Proof
1. Over the large `O` of the defect bound for a summand class, the separate hypotheses on the class, the jumps of the main summand, the single jumps of the characters and the rank assemble into a summand class, and that bound applies. {lean lines 665-667}

## About this proof
This is the defect at one place (7.5.69) with the clauses of a summand class written out as separate hypotheses, the form its user, the classes of local lattices (7.3.376), checks place by place. It is pure repackaging: the bound itself, `[G_ℓ : Γ] · rank · defectBound_ℓ` per summand, divided by `t_D` for a character, is the defect bound for a summand class (7.5.68), where the tame case at the level primes and the crystalline case are treated separately.

## Not opened
- The proof of the defect bound for a summand class (7.5.68).
- The definitions of the class of local lattices, of the weights of a main summand and of `defectBound_ℓ`, beyond the words above.
