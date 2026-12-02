## What this proof uses
- Standing assumptions: parameters `P` and `0 < ε < 1/100`. {lean New.eventually_exists_data_scales}
- Admissible data: a term `D` bundles all the choices the main inequality needs, among them an integer scale `x` given also by its logarithm, with `D.x = exp(log x)` the scale as a real number, scales `x₁` and `b` given by `log x₁` and `log b`, and the number `m` of lifts, with `√x ≤ m ≤ 2√x`. {lean New.Data} {lean New.Data.x}
- Existence of the data (1.3.217): for parameters `P` and `0 < ε < 1/100`, for all large integers `x` there are admissible data with integer scale `x`, `x^(ε/6) − 1 ≤ log x₁` and `x^ε ≤ log b ≤ x^ε + 1`, among other properties that this proof does not use. {lean New.eventually_exists_data}
- The conclusion (1.4.62): for parameters `P` and `0 < ε < 1/100`, for all large integers `x` there are admissible data `D` with `D.x = x`, `log b ≤ 2 x^ε`, `√x ≤ m` and `x^(ε/12) ≤ log x₁`. Order: ∀ P ∀ ε, eventually in `x`, ∃ D. {lean New.eventually_exists_data_scales}

## Proof
1. As `ε > 0`, `x^(ε/12)` tends to infinity with `x`, so `x^(ε/12) ≥ 2` for all large integers `x`. {lean lines 77-78}
2. So for all large integers `x` at once, `x ≥ 1`, `x^(ε/12) ≥ 2`, and existence of the data gives `D` with integer scale `x`, `log x₁ ≥ x^(ε/6) − 1` and `log b ≤ x^ε + 1`. {lean lines 79-80}
3. `x ≥ 1` also as a real number. {lean lines 81-81}
4. `D.x = x`: `D.x` is `exp(log x)`, which the data equate with the integer scale, and that is `x`. {lean lines 82-82}
5. Take this `D`. As `x ≥ 1`, `x^ε ≥ 1`, so `log b ≤ x^ε + 1 ≤ 2 x^ε`. {lean lines 83-83}
6. `√x = exp(log x / 2) ≤ m`, the lower end of the interval of `m`. {lean lines 84-85}
7. `x^(ε/6)` is the square of `x^(ε/12)`, and a number at least `2` is at most its square less `1`. So `log x₁ ≥ x^(ε/6) − 1 ≥ x^(ε/12)`. {lean lines 86-89}

## About this proof
This lemma draws from the existence of the data and from the interval of `m` the four facts that the bound at integers (1.4.64) uses. The existence theorem gives `log b ≤ x^ε + 1` and `log x₁ ≥ x^(ε/6) − 1`; this proof trades those additive `1`s for a factor `2` and a smaller exponent. The `1` next to `x^ε` is absorbed into a factor `2`, as `x^ε ≥ 1`. The `1` below `x^(ε/6)` is absorbed by halving the exponent to `ε/12`. The bound `√x ≤ m` is read off the interval of `m`.

A small example for the last trade: write `x^(ε/12)` as `2`; then `x^(ε/6) − 1 = 4 − 1 = 3 ≥ 2`. At `1.5` it fails, as `2.25 − 1 = 1.25 < 1.5`. A positive number is at most its square less `1` exactly from the golden ratio `(1 + √5)/2 ≈ 1.618` on, so step 1's threshold `2` is a round number above it. The threshold costs nothing here: `x^(ε/12) ≥ 2` holds for all large `x`, which is all the conclusion asks.

## Not opened
- The proof of the existence of the data.
- The definition of admissible data beyond the fields named above.
