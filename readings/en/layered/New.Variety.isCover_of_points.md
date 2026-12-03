## What this proof uses
- Standing assumptions: `O^♭` is the tilt of the ring of integers `O_C` of `C_p`, `p^♭` its element `ξ mod p`, and `𝔪` its maximal ideal. `V` is an `O^♭`-module killed by `p^♭`, and `y : b → b′` a map of perfect `O^♭`-algebras, ones on which `w ↦ w^p` is bijective. {lean New.Variety.isCover_of_points} {lean New.Variety.PerfectAlg}
- Tests and points: `perfectTilt` sends a `p`-adic test `T` to its tilt `T^♭`, a perfect `O^♭`-algebra. `y` is onto on points when, for every test `T`, every map from `b` to `T^♭` factors through `y`. {lean New.Variety.PadicTest.perfectTilt}
- Covers: with `h_b = Hom(b, –)` on perfect algebras, `h_{b′} → h_b` is a cover for the coefficients `X ↦ X ⊗ V ⊗ 𝔪` when the inclusion of its image into `h_b` induces bijections on cohomology in every degree. {lean New.Variety.IsCover}
- Relative classes: for a map `u : b₀ → b₁` of perfect algebras over a perfect base, and `A` a perfect algebra over that base, `H^n_u(A)` is the cohomology of `h_{b₀}` relative to the maps that factor through `u`, with coefficients `X ↦ A ⊗ X ⊗ V ⊗ 𝔪`, the first tensor over the base. A map `A → A′` pushes classes forward, compatibly with composition. {lean New.Variety.relFreeAbOfHom} {lean New.Variety.tensorPush} {lean New.Variety.tensorPush_comp}
- The cover criterion: let `i : b → b′` be `y` as a map of perfect `b`-algebras. Then `h_{b′} → h_b` is a cover if `H^n_i(E) = 0` for every `n` and every perfect `b`-algebra `E`. {lean New.Variety.isCover_reprMap_of_forall_subsingleton} {lean New.Variety.perfectAlgAlong} {lean New.Variety.structureMap}
- Totally ordered images: if `H^m_u` vanishes for every `m < n` and every perfect `A`, a nonzero class in `H^n_u(A)` stays nonzero under some `ψ : A → B`, `B` perfect, such that of any two images under `ψ` one divides the other. {lean New.Variety.exists_tensorPush_ne_zero_and_dvd_total}
- A valuation ring between: if `ψ : A → B` and `k : B → B′`, `k ≠ 0`, both have images totally ordered by divisibility, then `k ∘ ψ = ω ∘ α` for maps `α : A → R` and `ω : R → B′`, `R` a perfect valuation domain. {lean New.Variety.exists_perfect_valuationRing_factor}
- Quotients keep classes: if `p^♭` kills `V`, a nonzero class in `H^n_u(A)` stays nonzero in `A/I` when the image of `p^♭` in `A` divides every element of the ideal `I`, or is radical in `A`. {lean New.Variety.tensorPush_quotient_ne_zero}
- A test for a valuation ring: if `R` is a perfect valuation domain in which `p^♭` is neither `0` nor a unit, there are a test `T` and `φ : R → T^♭` with `R/ker φ → T^♭` faithfully flat and `ker φ ⊆ p^♭ R`. {lean New.Variety.exists_faithfullyFlat_padicTest}
- Descent: for maps `i : b₀ → b₁` and `b₁ → A` of perfect algebras over a perfect base `b₀`, and a faithfully flat map `ρ : R → A` of `b₀`-algebras, every class in `H^n_i(R)` is `0`. {lean New.Variety.faithfullyFlat_descent}

## Proof
1. By the cover criterion it is enough that `H^n_i(E) = 0`; argue by strong induction on `n`, for every perfect `b`-algebra `E` at once, so that `H^m_i = 0` for `m < n`, as totally ordered images needs. {lean lines 789-795}
2. Suppose `z ≠ 0` in `H^n_i(E)`. Totally ordered images, applied twice, give `ψ : E → B` and `k : B → B′` with `z` nonzero in `B′`, so `k ≠ 0`, and a valuation ring between gives `k ∘ ψ = ω ∘ α` through `R`. {lean lines 796-802}
3. `z` stays nonzero in `R`: if `α` killed it, so would `ω ∘ α = k ∘ ψ`. {lean lines 803-805}
4. `p^♭` is not radical in `R`: otherwise, by quotients keep classes with `I = R`, `z` would survive in `R/R = 0`. So `p^♭` is neither `0`, radical in the domain `R`, nor a unit, which is radical too. {lean lines 806-812}
5. A test for a valuation ring gives `T` and `φ : R → T^♭`. As `y` is onto on points, the map `b → R → T^♭` is `g ∘ y` for some `g : b′ → T^♭`. {lean lines 813-819}
6. As `ker φ ⊆ p^♭ R`, quotients keep classes: `z` stays nonzero in `R/ker φ`. But `R/ker φ → T^♭` is faithfully flat and a map of `b`-algebras for the structure `y ≫ g` on `T^♭`, so descent along `i` and `g` makes it `0`, a contradiction. {lean lines 820-824}

## About this proof
This is v-descent for the coefficients `X ↦ X ⊗ V ⊗ 𝔪` with `V` killed by `p^♭`: if `y : b → b′` is onto on points, `h_{b′} → h_b` is a cover. The proof shows that every relative class vanishes, by induction on the degree. A nonzero class is pushed into a perfect valuation domain `R`, where `p^♭` is neither zero nor a unit, so `R` maps to the tilt of a test, faithfully flat modulo a kernel inside `p^♭ R`. The class survives modulo that kernel because `p^♭` kills `V`; the point lifts to `b′` because `y` is onto on points, and descent then kills the class. Its user isAcyclicAt_perfectTilt applies it to the cover in each step of its induction.

## Not opened
- The proofs of the lemmas listed under Uses.
- The definitions of tests, the tilt, covers, relative cohomology and the push of classes, beyond the words above.
