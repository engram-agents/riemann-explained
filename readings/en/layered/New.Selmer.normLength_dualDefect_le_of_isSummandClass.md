## What this proof uses
- Standing assumptions: data `D` with rank bound `r_D`, `t_D = 5 r_D`, `m` lifts and level primes `p₀`, `p₁`; a prime `ℓ`, with `ℚ̄_ℓ` identified with `ℂ`; a group `Γ` with a topology over `G_ℓ = Gal(ℚ̄_ℓ/ℚ_ℓ)` through `toGp`; an embedding `e` of the field `E` of `D` into `ℚ̄_ℓ`; numbers `r`, `t`; multisets `J σ` of integers, one for each complex embedding `σ` of `E`.
- The hypotheses: the `J σ` are the weights of a main summand of rank `r`, `1 ≤ r ≤ r_D`, with a string of length `t ≤ t_D` (each weight low or near a lift weight, few small, few negative), and `Γ` is a completion group: `toGp` embeds it openly onto the elements of `G_ℓ` that fix every element of `e(E)`. {lean New.Selmer.IsMainSummandWeights} {lean New.Selmer.IsCompletionGroup}
- The conclusion: over every large coefficient ring `O`, for every family of lattices `L c` (`c` empty or `c < t`), filter `F` on `Γ`, conditions `K s` on polynomials over `O` and sets `U γ`: if the class is a summand class for the `L c` (next two lines), then for each `c` with `L c` in the class the bound below holds.
- The bound: the defect of the Tate dual of `L c`, normalised so that `O / ℓ` has length `1`, is at most `[G_ℓ : Γ] · rank(L c) · defectBound_ℓ / x`, with `x = 1` for the main summand and `x = t_D` for a character. {lean New.Selmer.defectBound}
- The summand class, its type: tame (`ℓ` a level prime and, for each `s` in inertia, `K s` holds for `X^e′ − 1`, `e′` the lcm of the `ℓ^a − 1` for `1 ≤ a ≤ r_D`, and for some monic polynomial over `ℤ_ℓ` of degree at most `(r_D + t_D) r_D`) or crystalline (`F = ⊤`, `K = ⊥`). {lean New.Selmer.IsSummandClass}
- Its jumps and rank: every member of `U γ` is a jump of some `L c`; `L` of the empty index has rank `r` and, at the embedding of `O` given by `g ∈ G_ℓ`, the jumps `J σ`, `σ = complexEmbeddingOf e g`; `L c`, `c < t`, has the single jump `c`. {lean New.Selmer.IsSummandClass}
- The class: a lattice is in the class for `F`, `K` and `U` if its periods fixed near `1` and along `F` span, each of its jumps at `γ` lies in `U γ`, and each polynomial allowed by `K s` kills `s` on its periods, for `s` in inertia. {lean New.Lift.InClass}
- Letters read thick (7.5.58): for every large `O` there are a Kummer chart of `Γ`, of degree `[G_ℓ : Γ]` and ramification at most `h₂ = r_D⁸`, a root of unity `ζ` in `O`, a predicate `T` and a sign `s` on `ℂ_ℓ`, with the clauses of the next line. {lean New.Selmer.eventually_exists_lettersReadThick}
- Its clauses: `T(g ζ)` says whether the place of `complexEmbeddingOf e g` is a b-place and `s(g ζ)` is its CM sign, for every `g` if `k t_D < ℓ` (`k = r_D + 1 − m`) and at the b-places otherwise. {lean New.Selmer.LettersReadThick}
- Its chart: unramified with `ℓ ≥ 7`, or `ℓ ≤ k t_D` and all signs agree; and for `ℓ ≤ k t_D` no three letters with `T` follow one another at distances `≤ log_ℓ h₂³` in an orbit of `z ↦ z^ℓ`. {lean New.Selmer.LettersReadThick}
- `t_D` is odd (1.3.175), so `0 < x ≤ t_D` for both values of `x`. {lean New.Data.t_odd}
- Embeddings of `O` (7.5.27): every `ℤ_ℓ`-algebra map `O → ℂ_ℓ` is the restriction of some `g ∈ G_ℓ`. {lean New.Selmer.coefficientEmbedding_surjective}
- Windows (7.5.52): with `w_i` the `i`-th lift weight at `σ`, `ε = cmSign σ`, `η = h₂² + 1`, `S = w_i − 2 t_D`: if each member of `J` is low or within `t_D` of `−ε w_i`, and each member of `U` is in `J` or in `[0, t)`, `t ≤ t_D`, then `U` lies in `[−η, η] ∪ −ε [S, S + 4 t_D]` and the dual jumps `−u − 1` in `[−η, η] ∪ ε [S, S + 4 t_D]`. {lean New.Selmer.fitsWindows_and_image_neg_sub_one}
- The dual class: the Tate dual `Hom(L, O(1))` of a lattice in the class for `F`, `K`, `U` lies in the class for `F`, `s ↦ K s⁻¹` and the sets of `−u − 1`, `u ∈ U γ`. {lean New.Lift.InClass.dual}
- Level primes (1.3.105): `p₀` and `p₁` are `≡ 1` modulo `q₁ d`. {lean New.Data.levelPrime_modEq_one}
- An onto completion group (7.5.59): if `ℓ ≡ 1` modulo the cyclotomic conductor of `D`, all of `G_ℓ` fixes `e(E)`, so `toGp` is onto. {lean New.Selmer.mem_range_of_modEq_one}
- One embedding (7.5.29): `g` and `g′` give the same complex embedding exactly when `g g′⁻¹` is in the image of `toGp`. {lean New.Selmer.IsCompletionGroup.complexEmbeddingOf_eq_iff}
- The tame case (7.5.67): at `ℓ = p_n`, for a completion group and a lattice in the dual class for `F`, `s ↦ K s⁻¹`, `U′`, if each `K s` on inertia is tame as above and, for one complex embedding `σ` and one `i ≤ m`, each `U γ` and `U′ γ` fits the windows of 7.5.52, then the defect is at most `[G_ℓ : Γ] · rank · defectBound_ℓ / x` for `0 < x ≤ t_D`. {lean New.Selmer.normLength_dualDefect_le_defectBound_of_isTameType}
- Crystalline sizes (7.5.50): for an open embedding `Γ → G_ℓ` and a crystalline lattice `L′` with jumps in `U′`, under the hypotheses of the next line, the defect of `L′` for the crystalline class with jumps in `U` is at most `[G_ℓ : Γ] · y`. {lean New.Selmer.normLength_dualDefect_le_of_crystallineSizes}
- Its hypotheses: the sizes `Q, m, h, G, b, δ, η, W` meet `CrystallineSizes`; `U g` and `U′ g` fit `[−η, η] ∪ ∓ε g [a, a + W]`, `a = b + δ` at thick `g`, `G + δ` at thin `g`; the negative jumps are at most `−h/2` with at most `μ` jumps of `L′` in `[−η, η]`, or every `U′ g` is in `[−η, 0]`; a Kummer chart reads thickness and sign. {lean New.Selmer.normLength_dualDefect_le_of_crystallineSizes}
- Its bound: `y ≥ 10⁵ (rank L′ · ⌊2λ/Q⌋ · m + μ λ)`, with `λ` the crystalline loss of `h`, `b` at `ℓ`. {lean New.Selmer.crystallineLoss}
- The sizes of the data (7.5.64): for `i ≤ m`, `CrystallineSizes` holds with `Q = k t_D`, `h = h₂`, `G` the off-weight, `b` the b-weight, `η = h₂² + 1`, `W = 4 t_D` and the shift `δ = i Δ + h₂ − 2 t_D`. {lean New.Selmer.crystallineSizes_data}
- Lattices in the class are potentially crystalline. {lean New.Lift.InClass.isPotentiallyCrystalline}
- Few low jumps (7.5.65): for a potentially crystalline lattice with the jumps `J(σ γ)` of a main summand, `U γ` inside `J(σ γ)` and `[0, t)`, and `U′ γ` jumps of its Tate dual, the negative members of `U γ` and `U′ γ` are at most `−h₂/2` and at most `⌊r m / k⌋` dual jumps at `γ` lie in `[−η, η]`. {lean New.Selmer.hasFewLowJumps_tateDual_of_isMainSummandWeights}
- One jump (7.5.66): a potentially crystalline lattice with the single jump `c < t_D` has Tate dual jumps `−c − 1` only, in `[−η, 0]`. {lean New.Selmer.subset_Icc_of_jump_eq_single}
- The bound fits (7.5.62): with `defectBound_ℓ = 10⁶ (m/k)(b v_ℓ(M) + λ)`, `b` the b-weight and `M = p₀ p₁`, for `0 < x ≤ t_D`, `10⁵ (ρ ⌊2λ/(k t_D)⌋ m + ⌊ρ m/(k x)⌋ λ) ≤ ρ · defectBound_ℓ / x`. {lean New.Selmer.crystalline_bound_le_defectBound}

## Proof
1. Take `O` large enough for a Kummer chart that reads thickness and sign (7.5.58), and unpack the summand class. {lean lines 550-555}
2. Put `x = 1` for the main summand and `x = t_D` for a character, so `0 < x ≤ t_D`, and take `i ≤ m` with every weight low or near `w_i`. {lean lines 556-558}
3. Each embedding `γ` of `O` comes from some `g ∈ G_ℓ`; call `σ γ` the complex embedding of that `g`. The jumps of the main summand at `γ` are `J(σ γ)`, and those of the character `L c` are `{c}`. {lean lines 559-568}
4. So each member of `U γ` is in `J(σ γ)` or is some `c < t`. {lean lines 569-571}
5. By the windows lemma, `U γ` and the dual jumps fit opposite windows at `σ γ`; the Tate dual of `L c` is in the dual class. {lean lines 572-580}
6. Tame case, `ℓ = p_n`. As `ℓ ≡ 1` modulo the conductor, `toGp` is onto, so all `g` give one complex embedding `σ`, and the tame lemma (7.5.67) gives the bound. {lean lines 581-590}
7. Crystalline case, `F = ⊤`, `K = ⊥`: keep in `U′ γ` only the true jumps of the dual, which is then crystalline with jumps in `U′`, and read the chart through `σ γ`. {lean lines 591-605}
8. Apply 7.5.50 with `Q = k t_D`, `h = h₂`, `μ = ⌊rank · m / (k x)⌋` and the sizes of 7.5.64. {lean lines 606-608}
   1. The jump clause: for the main summand, few low jumps (7.5.65); for a character, its dual jump `−c − 1` lies in `[−η, 0]` (7.5.66). {lean lines 609-618}
   2. The bound `y` holds by 7.5.62. {lean lines 619-620}

## About this proof
This is the local defect bound for a summand class (7.5.68): the Tate dual of a summand at a place above `ℓ` has crystalline defect at most `[G_ℓ : Γ] · rank · defectBound_ℓ`, divided by `t_D` for a character. The proof is a case split. At the level primes the class is tame, and the whole Galois group acts through one embedding, so the tame lemma applies. Elsewhere the class is crystalline, and the work is to put the jumps into windows: the weights of a main summand sit low or near one lift weight, the Tate dual mirrors them as `−u − 1`, and the crystalline size lemma turns windows, few low jumps and the size conditions of the data into the bound. Its user (7.5.69) restates the summand class as separate hypotheses.

## Not opened
- The proofs of the tame lemma (7.5.67), the crystalline size lemma (7.5.50) and the chart (7.5.58).
- The definitions of the defect, the crystalline periods, the Kummer chart and `CrystallineSizes`, beyond the words above; `defectBound_ℓ` beyond its gloss in the summand-defect reading (7.5.69).
