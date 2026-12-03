## What this proof uses
- Standing assumptions: a prime `ℓ`, the `ℓ`-adic cyclotomic character `cyc`, and a CM field `E` with a primitive `5040`-th root of unity and at least four infinite places, inside the algebraic closure `Ω` of `ℚ`; `F` is its real subfield, and `G_ν` is the set of elements of `Gal(Ω/E)` fixing the `ℓ^ν`-th roots of unity. {lean New.Selmer.TriangleEntry.exists_forall_mayFollow} {lean New.cyclotomicChar}
- The hypotheses: naturals `ν > 0`, `k`, `y`, `h` with `k + 2 ≤ y`; `γ` with `cyc(γ)^b − 1 ∣ ℓ^h` for `0 < b < k`; for every `g′`, some `δ` with `cyc(δ) = 1` is such that a set `W` contains most Frobenius data near `δ^{ℓ^ν} g′`. {lean New.mostFrobeniiAt} {lean New.FrobeniusDatum}
- Triangle entries: a place of `E` with a Frobenius element, off `ℓ`, whose Frobenius element fixes the `ℓ^ν`-th roots of unity; a finite set of primes of `F` to avoid; and a map from `Gal(Ω/E)` to `ℤ/ℓ^ν`. {lean New.Selmer.TriangleEntry} {lean New.Selmer.IsNuSplitPlace}
- May follow, the map: an entry `q` of exponent `s` may follow entries `f_i` of exponents `ty(i)` when its map is a Kummer map of exponent `s` for the earlier places of exponent `s`, off its primes to avoid; those include the primes of `F` above `ℓ` or below an earlier place of exponent `s`; and modulo `ℓ` its map is outside the span of the earlier maps of exponent `s`. {lean New.Selmer.TriangleEntry.MayFollow} {lean New.Selmer.reductionModL}
- May follow, the place: the prime of `F` below its place differs from those below the earlier places, lies in none of the earlier sets of primes to avoid nor in its own, and its Frobenius datum is in `W`. {lean New.Selmer.TriangleEntry.MayFollow} {lean New.Selmer.primeBelowPlus}
- May follow, its Frobenius element, for a given test element `g` and loss `L`: there the earlier maps vanish, twice the value of its map divides `L`, and, for every coefficient ring, the even classes of exponent `s` unramified off `ℓ` take twice their value at `g`. {lean New.Selmer.TriangleEntry.MayFollow} {lean New.Selmer.evenClasses}
- Kummer type (7.3.240): a Kummer map of exponent `s` is locally constant, and on `G_ν` it is a homomorphism that complex conjugation negates and that conjugation by `g` multiplies by `cyc(g)^(s+1)`. {lean New.Selmer.IsKummerMap.hasKummerType} {lean New.Selmer.HasKummerType}
- One more entry (7.3.308): under the hypotheses, with an exponent `s`, a test element `g` of trivial `cyc` and `4 ∣ ℓ^{3h}`, if finitely many entries lie above distinct primes of `F`, have maps of Kummer type of their exponents, and those of exponent `s` are independent modulo `ℓ`, then some entry of exponent `s` may follow them with test element `g` and loss `ℓ^{y h}`. {lean New.Selmer.TriangleEntry.exists_mayFollow}
- Choice along a well-founded order (7.3.304): if, whenever the values of a function before `j` each satisfy a condition with their predecessors, some value satisfies it at `j`, then some function satisfies it at every index. {lean New.Selmer.exists_forall_of_wellFoundedLT}
- Independence (7.3.296): a family of vectors indexed by a linear order, none of which lies in the span of the earlier ones, is linearly independent. {lean New.Selmer.linearIndependent_of_notMem_span_Iio}
- The conclusion (7.3.310): for a finite linear order `J`, exponents `ty(j) < k` and test elements `g_j` of trivial `cyc`, with `4 ∣ ℓ^{3h}` if `J` is nonempty, there are entries `f_j` such that each `f_j` may follow the `f_i` with `i < j` as an entry of exponent `ty(j)`, with test element `g_j` and loss `ℓ^{y h}`. {lean New.Selmer.TriangleEntry.exists_forall_mayFollow}

## Proof
1. By choice along `J`, it is enough to find, for each `j`, an entry that may follow given earlier entries `f_i`, `i < j`, each of which may follow the ones before it. {lean lines 507-508}
2. The earlier entries lie above distinct primes of `F`: for `i < i′ < j`, the prime below the place of `f_{i′}` differs from the one below `f_i`. {lean lines 509-510}
3. Each earlier map is a Kummer map of exponent `ty(i)`, so it has Kummer type `ty(i)`. {lean lines 511-512}
4. The earlier maps of exponent `ty(j)` are independent modulo `ℓ`: each lies outside the span of the earlier maps of its exponent, which contains the span of those before it among them. {lean lines 513-519}
5. One more entry, with exponent `ty(j)`, test element `g_j`, and `4 ∣ ℓ^{3h}` as `J` contains `j`, gives the entry at `j`. {lean lines 520-521}

## About this proof
This is the induction that chooses the entries of the prime triangle one at a time. Each choice is 7.3.308, and this proof only checks that the entries chosen so far meet its hypotheses: they lie above distinct primes of `F`, their maps have Kummer type, and the maps of each exponent are independent modulo `ℓ`, because each was chosen new modulo `ℓ` among the earlier maps of its exponent. Its user, 7.3.316, orders the pairs of an exponent and a test point first by the exponent, and reads the prime triangle off these entries.

## Not opened
- The proofs of 7.3.240, 7.3.296, 7.3.304 and 7.3.308.
- The definitions of Kummer maps, Kummer type, even classes, coefficient rings, `mostFrobeniiAt` and Frobenius data, beyond the words above.
