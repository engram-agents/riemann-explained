## What this proof uses
- Standing assumptions: a complex number `z` and reals `E ≥ 0`, `G ≥ 0`. {lean New.DiscreteSeries.norm_le_two_mul_re_add_mul}
- The hypotheses: the cone `‖z‖ ≤ 2 Re z + 12 E²` and the decay `‖z‖ ≤ G²`. {lean New.DiscreteSeries.norm_le_two_mul_re_add_mul}
- The conclusion (8.1.226): `‖z‖ ≤ 2 Re z + 6 E G`. {lean New.DiscreteSeries.norm_le_two_mul_re_add_mul}

## Proof
1. Suppose instead that `‖z‖ − 2 Re z > 6 E G`. {lean lines 377-377}
2. `6 E G ≥ 0`, as `E, G ≥ 0`. {lean lines 378-378}
3. The cone gives `‖z‖ − 2 Re z ≤ 12 E²`; the decay with `−Re z ≤ ‖z‖` (as `|Re z| ≤ ‖z‖`) gives `‖z‖ − 2 Re z ≤ 3 ‖z‖ ≤ 3 G²`; as `‖z‖ − 2 Re z > 6 E G ≥ 0` (steps 1-2) and `12 E² ≥ 0`, multiplying gives `(‖z‖ − 2 Re z)² ≤ 12 E² · 3 G² = (6 E G)²`. {lean lines 379-381}
4. But `0 ≤ 6 E G < ‖z‖ − 2 Re z` gives `(6 E G)² < (‖z‖ − 2 Re z)²`, against step 3. {lean lines 382-382}

## About this proof
This is the geometric mean of two bounds for `‖z‖ − 2 Re z`: the cone bounds it by `12 E²`, and the decay, with `−Re z ≤ ‖z‖`, by `3 G²`. A number with two upper bounds is at most their geometric mean whenever it is nonnegative, which gives `6 E G`. Its user is the cone with a decaying error (8.1.227), with `12 E²` the constant error of the cone (8.1.224) and `G²` the decay (8.1.225) at `w = 18q`, `q = (|n| + |m|)²`; so `E` and `G` are the two factors of its error term `6 E G`.

## Not opened
- Only standard order facts: `|Re z| ≤ ‖z‖`, and that multiplying or squaring nonnegative bounds preserves order.
