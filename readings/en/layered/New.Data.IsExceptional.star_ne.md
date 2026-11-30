## What this proof uses
- Standing assumptions: data `D`; an exceptional prime `p`; a finite place `w` of `E` above `p`.
- An exceptional prime is inert in `K`. {lean New.Data.IsExceptional.chiK_eq_neg_one}
- Which elements fix a prime above `p`: for `p` inert and `w` above `p`, an infinite place, read as an element of `Gal(E/K)`, fixes `w` exactly when it is an even power of the place named by `−p`. {lean New.Parameters.smul_eq_self_iff_of_inert}
- Which elements conjugate it: it sends `w` to its conjugate exactly when it is an odd power of that place. {lean New.Parameters.smul_eq_star_iff_of_inert}
- The number `m` of lifts is even. {lean New.Data.m_even}
- At an exceptional prime, `m` divides the order of the place named by `−p`. {lean New.Data.IsExceptional.m_dvd_orderOf}

## Proof
1. Suppose `w` equals its conjugate. The identity fixes `w`, being the zeroth power of the place named by `−p`. {lean lines 184-188}
2. Then the identity also sends `w` to its conjugate, so it is an odd power `i` of the place named by `−p`. {lean lines 189-190}
3. The order of that place divides the odd number `i`, but the even number `m` divides the order, a contradiction. {lean lines 191-192}

## About this proof
For a prime above an inert `p` in `E = K(ζ_{q₁})`, the elements of `Gal(E/K)` that fix it are the even powers of the place named by `−p`, and those that send it to its conjugate are the odd powers. So a prime could equal its conjugate only if the identity were an odd power, that is, only if the order of `−p` were odd. At an exceptional prime that order is a multiple of the even number `m`, so it is even and no prime above `p` equals its conjugate. This is what lets a full mark keep exactly one prime of each pair.

## Not opened
- The description of the decomposition group at an inert prime by powers of `−p`.
- Why `m` divides the order of `−p` at an exceptional prime.
