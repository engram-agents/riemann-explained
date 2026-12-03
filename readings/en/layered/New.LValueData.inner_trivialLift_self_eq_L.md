## What this proof uses
- Standing assumptions: a CM field `E` with Weil data, its real subfield `F`; an index set `n` of size `2k`, the rank; lift data `X`: chosen and twist places of `E`, row lengths, and a character `μ` of `U(1)(𝔸)` of weight `−(rowLength(τ) + k)` at each infinite place `τ`, with tame part trivial off these places. `q_w` is the norm of a place `w`. {lean New.LValueData.inner_trivialLift_self_eq_L} {lean New.FinPlace.q}
- The hypotheses: the rank `card n = 2k`, with `k > 1`. {lean New.LValueData.inner_trivialLift_self_eq_L}
- The lift (6.4.45): `Φ = X.trivialLift` is `I · Θ_W 1`, the theta lift to the definite `U(n)` of the constant `1` on `U(1)`, times the index `I` of the level `X.chosenLevel` in the integral points of `U(1)`. {lean New.LValueData.trivialLift_eq_smul_thetaLift} {lean New.LValueData.chosenLevel}
- The index (6.4.53): `I` is the product of the `q_w − 1` over the chosen places `w`. {lean New.LValueData.stdLevelIndex_chosenLevel} {lean New.stdLevelIndex}
- The inner product formula (6.4.60): if `card n > 2`, `‖Θ_W 1‖²` is the product of: the volumes of `[U(1)]` and `[U(n)]` over `I`; the hook number `h_λ` and dimension `m_λ` of `λ`, the column counts of the descent pair; the level index `J` on `U(n)`; the block mean square `B`, the product of `q_w^(−2k)` at the chosen and `(q_w − 1)/q_w` at the twist places; and the vacuum sum `V`. {lean New.LValueData.inner_thetaLift_constForm_self} {lean New.LValueData.descentPair}
- The vacuum sum in rank one: for a character `ν` of weight `l`, tame part trivial off a set `S` of places, and rank `2k`, `k > 1`, the vacuum sum of `ν υ^k` over the places off `D = S ∪ S̄` is `L^D(k)` over the Euler product at `k` of the signs `placeSign` off `D`; `υ` is the splitting character, `L^D` the `L`-function of `ν⁻¹` without the factors at `D`. {lean New.vacuumSum_eq_L_div_eulerProd} {lean New.SiegelWeil.vacuumSum} {lean New.WeilData.upsilonU1}
- The character (3.2.126) of the descent pair of `X` (6.4.5) is `μ υ^k`, by definition. {lean New.DescentPair.charV} {lean New.LValueData.descentPair}
- The Euler product of the signs (6.4.61): `Z(k)`, the Euler product at `k` of the signs `placeSign` over the finite places of `E`, is not `0` for `k > 1` (by its docstring it is `ζ_F(2k)` when `E` is unramified over `F` at the finite places; that is not proved there). {lean New.eulerProd_placeSign_ne_zero} {lean New.placeSign} {lean New.eulerProd}
- Removing the places of `X` (6.4.62): the Euler product of the signs off the places of `X` and their conjugates is `Z(k)` times `1 − q_w^(−2k)` for each place `w` of `X`. {lean New.LValueData.eulerProd_indicator_placeSign} {lean Set.conjClosure} {lean New.LevelPlaces.placeAt}
- The level factors (6.4.58): `B · J` times the product of the `(1 − q_w^(−2k))⁻¹` over the places of `X` is `R^(2k − 1)`, where `R` is the product of the norms of the twist places. {lean New.LValueData.blockMeanSquare_mul_relIndex_mul_prod_eq_pow}

## Proof
1. Write the rank as `2k`, so that `k = card n / 2`. {lean lines 582-582}
2. By 6.4.53 the product of the `q_w − 1` over the chosen places is `I`. {lean lines 583-584}
3. The character of the descent pair is `μ υ^k`, so the vacuum sum in rank one and 6.4.62 give `V = L(k)/Z(k)` times the product of the `(1 − q_w^(−2k))⁻¹` over the places of `X`, with `L = L^D` the `L`-function of `μ⁻¹` without the factors at the places of `X` and their conjugates. {lean lines 585-590}
4. `C ≠ 0`, as the volumes are not `0` and `Z(k) ≠ 0` (6.4.61). {lean lines 591-591}
5. By 6.4.45, `‖Φ‖² = I² ‖Θ_W 1‖²`. The inner product formula (`2k > 2`), step 3, step 2 and the level factors (6.4.58) turn this, after clearing the denominators `I` and `Z(k)`, into `I` times the two volumes divided by `Z(k)`, times `h_λ`, `m_λ`, `L(k)` and `R^(2k − 1)`. {lean lines 592-596}

## About this proof
This computes the squared norm of the simplest lift exactly: the theta lift of the constant `1` from `U(1)` to the definite `U(n)`. The inner product formula gives it as a product of volumes, data of the weight, local factors at the places of `X` and an Euler product of vacuum coefficients. The Euler product is `L(k)/Z(k)`, an `L`-value over the Euler product `Z(k)` of the signs, once the factors at the places of `X` are taken out, and those factors, with the local factors, collapse to the power `R^(2k − 1)` of the norms of the twist places. What is left is an `L`-value times explicit numbers, with a constant `C` that does not depend on `X`'s places. Of its users, 6.4.64 turns it into one constant times an `L`-value times `R^(2k − 1)` for every twist, and 6.4.115 takes its logarithm when there are no twist places.

## Not opened
- The proofs of 6.4.45, 6.4.53, 6.4.58, 6.4.60, 6.4.61 and 6.4.62, and of the vacuum sum in rank one.
- The definitions of lift data, the theta lift, the hook number, the vacuum sum and `placeSign`, beyond the words above.
