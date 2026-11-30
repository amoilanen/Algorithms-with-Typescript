# String Matching

_Given a text $T$ of length $n$ and a pattern $P$ of length $m$, find all positions in $T$ where $P$ occurs. This deceptively simple problem — searching for a word in a document, a DNA motif in a genome, a keyword in a log file — is one of the most fundamental in Computer Science. In this chapter we develop three algorithms of increasing sophistication: the naive brute-force approach, the Rabin-Karp algorithm based on rolling hashes, and the Knuth-Morris-Pratt (KMP) algorithm based on the failure function. Each illustrates a different strategy for avoiding redundant comparisons._

## The pattern matching problem

**Input.** A text string $T[0 \ldots n-1]$ and a pattern string $P[0 \ldots m-1]$, where $1 \le m \le n$. Here $T[i \ldots j]$ denotes the substring of $T$ from index $i$ to index $j$, both inclusive.

**Output.** All indices $i$ such that $T[i \ldots i+m-1] = P$, i.e., all positions where the pattern occurs in the text.

We call each such $i$ a **valid shift**. A shift $i$ is **invalid** if $T[i \ldots i+m-1] \ne P$. The implementations in this chapter also accept $m > n$, where no shift exists, and $m = 0$; in both cases they return an empty list (for $m = 0$ this is a convention).

There are $n - m + 1$ possible shifts to check ($i = 0, 1, \ldots, n - m$). The challenge is to avoid checking each one character by character from scratch. The three algorithms in this chapter differ in how they eliminate invalid shifts:

| Algorithm | Strategy | Time (worst) | Time (expected) | Extra space |
|-----------|----------|:------------:|:---------------:|:-----:|
| Naive | Check every shift from scratch | $O(nm)$ | $O(n)$ | $O(1)$ |
| Rabin-Karp | Use hashing to filter shifts | $O(nm)$ | $O(n + m)$ | $O(1)$ |
| KMP | Use a failure function to skip shifts | $O(n + m)$ | $O(n + m)$ | $O(m)$ |

The expected times rest on assumptions that we make precise in the sections below: for the naive algorithm, that the text is random; for Rabin-Karp, that hash values behave like random numbers and that the pattern occurs only a few times. KMP needs no assumption.

## Naive string matching

The simplest approach: for each possible starting position $i$ in the text, compare the pattern against $T[i \ldots i+m-1]$ character by character. If all $m$ characters match, record $i$ as a valid shift. If any character fails to match, move to position $i+1$ and start over.

### Algorithm

```
NAIVE-MATCH(T, P):
    n ← length(T)
    m ← length(P)
    for i ← 0 to n − m:
        j ← 0
        while j < m and T[i + j] = P[j]:
            j ← j + 1
        if j = m:
            report match at position i
```

### Trace through an example

Consider $T =$ `aabaabaac` and $P =$ `aabac`. We have $n = 9$ and $m = 5$.

| Shift $i$ | Comparison | Result |
|:---------:|-----------|--------|
| 0 | `aabaa` vs `aabac` | Mismatch at $j=4$ (`a` $\ne$ `c`) |
| 1 | `abaab` vs `aabac` | Mismatch at $j=1$ (`b` $\ne$ `a`) |
| 2 | `baaba` vs `aabac` | Mismatch at $j=0$ (`b` $\ne$ `a`) |
| 3 | `aabaa` vs `aabac` | Mismatch at $j=4$ (`a` $\ne$ `c`) |
| 4 | `abaac` vs `aabac` | Mismatch at $j=1$ (`b` $\ne$ `a`) |

No match is found. Notice that at shift 0 we successfully matched four characters before failing, yet at shift 1 we start the comparison entirely from scratch — discarding all information gained from the previous attempt. The algorithms that follow exploit this wasted information.

### Implementation

```typescript
export function naiveMatch(text: string, pattern: string): number[] {
  const n = text.length;
  const m = pattern.length;
  const result: number[] = [];

  if (m === 0) return result;
  if (m > n) return result;

  for (let i = 0; i <= n - m; i++) {
    let j = 0;
    while (j < m && text[i + j] === pattern[j]) {
      j++;
    }
    if (j === m) {
      result.push(i);
    }
  }

  return result;
}
```

### Complexity analysis

The outer loop runs $n - m + 1$ times, and the inner loop makes at most $m$ character comparisons per shift. The total number of character comparisons is therefore at most $(n - m + 1) \cdot m = O(nm)$. The bound is attained: for $T =$ `aaa...a` and $P =$ `aaa...ab`, every shift matches the first $m - 1$ characters and fails at the last one, so every shift costs exactly $m$ comparisons. When $m \le n/2$, the total $(n - m + 1) \cdot m$ is at least $nm/2$, so the worst case is $\Theta(nm)$.

**Best case.** If the first character of the pattern never appears in the text, every shift is eliminated after a single comparison: $n - m + 1$ comparisons in total.

**Average case.** Suppose the text is random: each character is drawn independently and uniformly from an alphabet $\Sigma$ with $|\Sigma| \ge 2$. At any shift, the comparison of $P[j]$ with $T[i+j]$ is made only if the $j$ characters before it matched, which happens with probability $(1/|\Sigma|)^j$. Summing over $j$, the expected number of comparisons per shift is at most the geometric series

$$\sum_{j=0}^{m-1} \frac{1}{|\Sigma|^j} < \frac{1}{1 - 1/|\Sigma|} \le 2,$$

so the expected total is less than $2(n - m + 1) = O(n)$. For a large alphabet the bound is close to $1 + 1/|\Sigma|$. The catch is the assumption: real text is not random. Repetitive data, such as DNA or machine-generated logs, can contain many long partial matches with the pattern and push the naive algorithm toward its worst case.

**Space.** $O(1)$ beyond the output array. No preprocessing is needed.

## Rabin-Karp string matching

The Rabin-Karp algorithm avoids re-examining every character at every shift by using **hashing**. The idea: compute a hash of the pattern and a hash of each text window of length $m$. If the hashes differ, the window cannot match and we skip it without comparing characters. If the hashes match, we verify character by character to eliminate false positives: a window whose hash equals the pattern's but whose characters differ is called a **spurious hit**. Since equal strings always have equal hashes, skipping a window never loses an occurrence, and since every reported shift has passed the verification, the algorithm reports exactly the valid shifts.

The key insight is that the hash of the next window $T[i+1 \ldots i+m]$ can be computed from the hash of the current window $T[i \ldots i+m-1]$ in $O(1)$ time using a **rolling hash**. This makes the overall hash computation $O(n)$ rather than $O(nm)$.

### Rolling hash

We treat each string of length $m$ as an $m$-digit number in base $d$, using the numeric code of each character as a digit, and take the result modulo a prime $q$. In formulas, $T[i]$ stands for the code of the character $T[i]$. The window at shift $i$ is the number

$$
x_i = T[i] \cdot d^{m-1} + T[i+1] \cdot d^{m-2} + \cdots + T[i+m-1] = \sum_{j=0}^{m-1} T[i+j] \cdot d^{m-1-j},
$$

and its hash is $t_i = x_i \bmod q$. The pattern's hash $p$ is defined in the same way. This is the polynomial hash of strings from Chapter 8 ("Hashing strings") with base $d$ and modulus $q$, and like there we compute it left to right by Horner's rule: start from 0 and, for each character, multiply by $d$, add the character's code, and reduce mod $q$. Here $x \bmod q$ is the remainder as defined in Chapter 3: it always lies in $0, 1, \ldots, q-1$, also for negative $x$ (for example, $-28 \bmod 13 = 11$, because $-28 = -3 \cdot 13 + 11$). Usually $d$ is chosen at least as large as the alphabet, so that different strings give different numbers $x_i$ and only the reduction mod $q$ can make two of them collide. Correctness does not depend on this: all Rabin-Karp needs is that equal strings have equal hashes.

When we slide the window one position to the right, the next number $x_{i+1}$ loses the leading digit $T[i]$, keeps the digits $T[i+1], \ldots, T[i+m-1]$, each now one position higher, and gains the new last digit $T[i+m]$:

$$
x_{i+1} = d \cdot \big( x_i - T[i] \cdot d^{m-1} \big) + T[i+m].
$$

Subtracting $T[i] \cdot d^{m-1}$ removes the leading digit, multiplying by $d$ moves every remaining digit one position up, and adding $T[i+m]$ appends the new last digit. For example, with $d = 10$: from $3141$, removing the leading $3$ gives $141$, multiplying by $10$ gives $1410$, and adding $5$ gives $1415$.

The remainder mod $q$ of a sum, difference, or product depends only on the remainders of the operands. So we can apply the same recurrence to the hashes, with $d^{m-1}$ replaced by the constant $h = d^{m-1} \bmod q$, which we precompute once:

$$
t_{i+1} = \Big( d \cdot \big( t_i - T[i] \cdot h \big) + T[i+m] \Big) \bmod q.
$$

The algorithm evaluates this in two steps, reducing mod $q$ after each one. The first step, $(t_i - T[i] \cdot h) \bmod q$, drops the leading character and gives the hash of the $m - 1$ characters $T[i+1 \ldots i+m-1]$ that the two windows share. The second step multiplies by $d$, adds $T[i+m]$, and reduces again. Reducing after each step keeps the numbers small, which matters in JavaScript, as we will see in the implementation.

### Algorithm

```
RABIN-KARP(T, P):
    n ← length(T)
    m ← length(P)
    d ← 256                          // base of the hash
    q ← 1000000007                   // large prime
    h ← d^(m−1) mod q                // weight of the leading character

    // Initial hashes
    patternHash ← 0
    windowHash ← 0
    for j ← 0 to m − 1:
        patternHash ← (patternHash · d + P[j]) mod q
        windowHash ← (windowHash · d + T[j]) mod q

    // Slide the window
    for i ← 0 to n − m:
        if windowHash = patternHash:
            if T[i..i+m−1] = P:      // verify to rule out a spurious hit
                report match at position i
        if i < n − m:
            windowHash ← (windowHash − T[i] · h) mod q      // drop T[i]
            windowHash ← (windowHash · d + T[i+m]) mod q    // append T[i+m]
```

The variables `windowHash` and `patternHash` hold $t_i$ and $p$, and `mod` is the non-negative remainder.

### Trace through an example

Consider $T =$ `31415926` and $P =$ `1415`. To keep the numbers small, we use the value of each digit as its code, $d = 10$ and $q = 13$. (The implementation below uses character codes, $d = 256$ and $q = 1{,}000{,}000{,}007$, but performs exactly the same steps.)

- $h = 10^3 \bmod 13 = 12$, since $1000 = 76 \cdot 13 + 12$.
- $\text{patternHash} = 1415 \bmod 13 = 11$, since $1415 = 108 \cdot 13 + 11$.

The hash of the first window is computed in the same way as the pattern's: $3141 \bmod 13 = 8$. Each later hash is rolled from the one in the row above, in the two steps of the algorithm:

| $i$ | Window | Drop the leading digit | Append the new digit | Hash | Hit? |
|:--:|:------:|:-----------------------------:|:-----------------------------:|:----:|:--------:|
| 0 | `3141` | | | 8 | No |
| 1 | `1415` | $(8 - 3 \cdot 12) \bmod 13 = 11$ | $(11 \cdot 10 + 5) \bmod 13 = 11$ | 11 | **Match** |
| 2 | `4159` | $(11 - 1 \cdot 12) \bmod 13 = 12$ | $(12 \cdot 10 + 9) \bmod 13 = 12$ | 12 | No |
| 3 | `1592` | $(12 - 4 \cdot 12) \bmod 13 = 3$ | $(3 \cdot 10 + 2) \bmod 13 = 6$ | 6 | No |
| 4 | `5926` | $(6 - 1 \cdot 12) \bmod 13 = 7$ | $(7 \cdot 10 + 6) \bmod 13 = 11$ | 11 | **Spurious** |

Each value after the first step is the hash of the three digits that two consecutive windows share; for example, $141 \bmod 13 = 11$. Each rolled hash equals the window's value mod 13 computed directly; for example, $5926 = 455 \cdot 13 + 11$.

At shift 1 the hashes agree, the verification compares `1415` with the pattern character by character, and the algorithm reports a match at $i = 1$. The hit at shift 4 is spurious: `5926` and `1415` are different numbers that leave the same remainder when divided by 13. The verification rejects it after a single comparison (`5` $\ne$ `1` at $j = 0$). With $q = 1{,}000{,}000{,}007$ such coincidences are rare, but they cannot be ruled out, which is why the verification step is needed.

### Implementation

```typescript
export function rabinKarp(text: string, pattern: string): number[] {
  const n = text.length;
  const m = pattern.length;
  const result: number[] = [];

  if (m === 0) return result;
  if (m > n) return result;

  // Every intermediate value below stays under 2^46, far from 2^53, above
  // which JavaScript numbers no longer represent all integers exactly:
  // hashes are below q < 2^30 and character codes below 2^16.
  const d = 256; // base (the size of the extended ASCII alphabet)
  const q = 1_000_000_007; // prime modulus

  // Precompute d^(m-1) mod q — the weight of the highest-order character
  let h = 1;
  for (let i = 0; i < m - 1; i++) {
    h = (h * d) % q;
  }

  // Initial hash values for the pattern and the first text window
  let patternHash = 0;
  let windowHash = 0;
  for (let i = 0; i < m; i++) {
    patternHash = (patternHash * d + pattern.charCodeAt(i)) % q;
    windowHash = (windowHash * d + text.charCodeAt(i)) % q;
  }

  // Slide the pattern across the text
  for (let i = 0; i <= n - m; i++) {
    // When hashes match, verify character by character
    if (windowHash === patternHash) {
      let match = true;
      for (let j = 0; j < m; j++) {
        if (text[i + j] !== pattern[j]) {
          match = false;
          break;
        }
      }
      if (match) {
        result.push(i);
      }
    }

    // Compute the hash for the next window in two steps, reducing after each
    if (i < n - m) {
      // Drop the leading character text[i]
      windowHash = (windowHash - text.charCodeAt(i) * h) % q;
      // JavaScript's % can return negative values; ensure non-negative
      if (windowHash < 0) {
        windowHash += q;
      }
      // Shift by one digit and append the trailing character text[i + m]
      windowHash = (windowHash * d + text.charCodeAt(i + m)) % q;
    }
  }

  return result;
}
```

A few details of the implementation deserve a comment.

- **Character codes.** `charCodeAt` returns a UTF-16 code unit, a number from 0 to 65535, so characters outside extended ASCII have codes of 256 and above, larger than the base $d = 256$. As explained above, this does not affect correctness: equal windows still have equal hashes, and every hit is verified.
- **Negative remainders.** JavaScript's `%` operator gives a result with the sign of the dividend: `-28 % 13` is `-2`, not $11$. The first step of the update subtracts, so its result can be negative, and the `if` adds `q` to bring it back to $0, \ldots, q-1$.
- **Exact arithmetic.** JavaScript numbers are 64-bit floating-point values, which represent every integer exactly only up to $2^{53} \approx 9 \cdot 10^{15}$; larger results are rounded. Hashes are below $q < 2^{30}$ and character codes below $2^{16}$, so in the first step the product `text.charCodeAt(i) * h` is below $2^{16} \cdot 2^{30} = 2^{46}$, and in the second step `windowHash * d + text.charCodeAt(i + m)` is below $2^{30} \cdot 2^{8} + 2^{16} < 2^{39}$. Every value is exact. This is why the update reduces mod $q$ between the two steps. Written as one expression, `((windowHash - text.charCodeAt(i) * h) * d + text.charCodeAt(i + m)) % q`, the intermediate value can exceed $2^{53}$ when the dropped character has a code above about 35,000, as all Korean syllables, many Chinese characters, and most emoji (stored as two code units, both above 55,000) do. The value can then be rounded, the error is carried into the hashes of the following windows, and the search silently misses matches in such text.

### Complexity analysis

**Preprocessing.** Computing $h = d^{m-1} \bmod q$ and the two initial hashes takes $\Theta(m)$.

**Searching.** At each of the $n - m + 1$ shifts, the hash comparison and the rolling update cost $O(1)$. When the hashes are equal, the verification makes up to $m$ character comparisons. Let $v$ be the number of valid shifts (occurrences of $P$) and $s$ the number of spurious hits. The total time is

$$
O\big(m + (n - m + 1) + m(v + s)\big) = O\big(n + m(v + s)\big),
$$

using $m \le n$. So everything depends on the number of hits.

- **Worst case.** On $T =$ `aaa...a` and $P =$ `aaa...a`, every one of the $n - m + 1$ shifts is valid, so $v = n - m + 1$, and the verifications alone make $(n - m + 1) \cdot m$ comparisons. As for the naive algorithm, this is $\Theta(nm)$ when $m \le n/2$, and no hash function can help, because these hits are real matches. Spurious hits can be just as costly: for fixed $d$ and $q$, an adversary who knows them can construct a text and pattern in which every window is a spurious hit (Exercise 20.3 does this for a small $q$). The worst-case time is $O(nm)$.
- **Expected case.** The usual analysis assumes that the hashes of different strings behave like independent random numbers, each equally likely to be any of $0, 1, \ldots, q-1$. Under this assumption, each of the at most $n - m + 1$ invalid shifts is a spurious hit with probability $1/q$, so the expected number of spurious hits is $\mathbb{E}[s] \le (n - m + 1)/q$, and the expected verification cost they cause is at most $m(n - m + 1)/q$, which is at most $n$ when $q \ge m$. The expected running time is therefore $O(n + mv)$, which is $O(n + m)$ when the pattern occurs only a constant number of times. For scale: with $q = 1{,}000{,}000{,}007$ and a text of a million characters, the expected number of spurious hits is at most $0.001$.

> **Is the assumption justified?** Not for our implementation as written: it uses fixed $d$ and $q$, nothing in it is random, and the worst-case inputs above exist. The assumption can be replaced by a guarantee that holds for every input by choosing the base $d$ uniformly at random from $\{0, 1, \ldots, q-1\}$ on each call, after the input is fixed, with $q$ prime and larger than every character code. Two different strings $x$ and $y$ of length $m$ then have equal hashes exactly when $d$ is a root, modulo $q$, of the polynomial
>
> $$D(z) = \sum_{j=0}^{m-1} \big(x[j] - y[j]\big) \, z^{m-1-j}.$$
>
> Since $x \ne y$ and all character codes are below $q$, some coefficient $x[j] - y[j]$ is not divisible by $q$, so $D$ is a nonzero polynomial of degree at most $m - 1$ modulo $q$. Such a polynomial has at most $m - 1$ roots modulo a prime $q$, just as a nonzero real polynomial of degree $m - 1$ has at most $m - 1$ real roots. (This is a standard fact of number theory that we do not prove here; see CLRS, Chapter 31. It is one reason for choosing $q$ prime.) So each invalid shift is a spurious hit with probability at most $(m-1)/q$, and with $q \ge m^2$ the expected verification cost of spurious hits is at most $(n - m + 1) \cdot m \cdot (m-1)/q < n$. The expected running time is then $O(n + mv)$ for every input, where the expectation is over the random choice of $d$ only.

**Space.** $O(1)$ beyond the output array.

### Why Rabin-Karp matters

Rabin-Karp's main advantage over the other algorithms in this chapter is its easy generalization to **multi-pattern search**: given $k$ patterns of the same length $m$, compute their hashes and store them in a hash table (Chapter 8), then look up each window's hash in the table and verify the window against the patterns stored under that hash. When matches and spurious hits are few, this takes expected $O(n + km)$ time for all $k$ patterns together, compared with $O(k(n + m))$ for running KMP $k$ times. (Patterns of different lengths need one rolling hash per distinct length.)

Rolling hashes of this kind are also used in **plagiarism detection**: hashing every substring of a fixed length in two documents and looking for equal hashes finds candidate shared passages.

## Knuth-Morris-Pratt (KMP)

The KMP algorithm achieves $O(n + m)$ time in the **worst case**, not just in expectation. The key idea: when a mismatch occurs at shift $s$ after matching $j$ characters of the pattern, we have already seen the text characters $T[s \ldots s+j-1]$ and know they equal $P[0 \ldots j-1]$. Instead of restarting from scratch at shift $s+1$, we can use this information to determine the longest possible overlap between the end of the matched characters and the start of the pattern, which tells us how far the pattern can be shifted while still maintaining a partial match. The comparison then continues at the same text character: the algorithm never moves backward in the text.

This information is encoded in the **failure function** (also called the **prefix function**).

### The failure function

For a pattern $P[0 \ldots m-1]$, define:

$$
\pi[j] = \text{length of the longest proper prefix of } P[0 \ldots j] \text{ that is also a suffix of } P[0 \ldots j]
$$

In other words, $\pi[j]$ is the length of the longest string that appears both at the start and the end of $P[0 \ldots j]$, excluding the trivial case of the entire string. A **proper** prefix of a string is any prefix other than the whole string, including the empty one. A proper prefix that is also a suffix is called a **border**, so $\pi[j]$ is the length of the longest border of $P[0 \ldots j]$. The empty string is a border of every nonempty string, so $\pi[j] = 0$ when $P[0 \ldots j]$ has no nonempty border.

**Example.** For $P =$ `ababaca`:

| $j$ | $P[0 \ldots j]$ | Longest proper prefix = suffix | $\pi[j]$ |
|:---:|----------|-------------------------------|:---------:|
| 0 | `a` | (none) | 0 |
| 1 | `ab` | (none) | 0 |
| 2 | `aba` | `a` | 1 |
| 3 | `abab` | `ab` | 2 |
| 4 | `ababa` | `aba` | 3 |
| 5 | `ababac` | (none) | 0 |
| 6 | `ababaca` | `a` | 1 |

### Computing the failure function

The failure function can be computed in $O(m)$ time by recognizing that computing $\pi$ is itself a pattern-matching problem: we are matching the pattern against itself.

```
COMPUTE-FAILURE(P):
    m ← length(P)
    π[0] ← 0
    k ← 0
    for i ← 1 to m − 1:
        while k > 0 and P[k] ≠ P[i]:
            k ← π[k − 1]            // fall back
        if P[k] = P[i]:
            k ← k + 1
        π[i] ← k
    return π
```

The variable $k$ tracks the length of the current match between a prefix and a suffix: at the start of iteration $i$, $k = \pi[i-1]$, the length of the longest border of $P[0 \ldots i-1]$. A nonempty border of $P[0 \ldots i]$ is a border of $P[0 \ldots i-1]$ (possibly empty) followed by the character $P[i]$, so we first try to extend the longest one: if $P[k] = P[i]$, then $\pi[i] = k + 1$. When a mismatch occurs, we "fall back" to $\pi[k-1]$, the length of the next shorter border of $P[0 \ldots i-1]$ (we prove this in "Why KMP is correct" below), and try again. If no border can be extended, not even the empty one, $\pi[i] = 0$. This cascade of fallbacks is the heart of KMP.

**Why is this $O(m)$?** The inner `while` loop can run many times for a single $i$, so instead of bounding it per iteration we bound the total number of its iterations, the fallbacks, over the whole run, in the spirit of the amortized analysis of Chapter 2:

- $k$ starts at 0 and never becomes negative.
- $k$ increases only in the `if`, by exactly 1, at most once per iteration of the `for` loop, so at most $m - 1$ times in total.
- Each fallback replaces $k$ by $\pi[k-1]$, the length of a border of $P[0 \ldots k-1]$. A border is a proper prefix, so $\pi[k-1] \le k - 1$, and each fallback decreases $k$ by at least 1.

Since $k$ never becomes negative, its total decrease cannot exceed its total increase, so there are at most $m - 1$ fallbacks in the whole run. Outside the `while` loop, each of the $m - 1$ iterations of the `for` loop does $O(1)$ work, and each fallback does $O(1)$ work, so COMPUTE-FAILURE runs in $O(m)$ time. Counted in character comparisons: each fallback costs one, and each iteration of the `for` loop makes at most two more (one that ends the `while` loop with $P[k] = P[i]$, and one in the `if`), so there are at most $3(m-1)$ in total.

### The KMP search algorithm

With the failure function in hand, the search proceeds as follows. We maintain a variable $q$ that tracks how many characters of the pattern are currently matched against the text: the first $q$ characters of $P$ equal the last $q$ text characters read. (This $q$ has nothing to do with the modulus $q$ of Rabin-Karp; both names are traditional.) On a mismatch, we fall back to $\pi[q-1]$ instead of restarting from 0:

```
KMP-SEARCH(T, P):
    n ← length(T)
    m ← length(P)
    π ← COMPUTE-FAILURE(P)
    q ← 0                                 // characters matched so far
    for i ← 0 to n − 1:
        while q > 0 and P[q] ≠ T[i]:
            q ← π[q − 1]                  // fall back
        if P[q] = T[i]:
            q ← q + 1
        if q = m:
            report match at position i − m + 1
            q ← π[q − 1]                  // continue for overlapping matches
```

### Step-by-step trace

Let $T =$ `abababaababaca` and $P =$ `ababaca`. The failure function is $\pi = [0, 0, 1, 2, 3, 0, 1]$.

| $i$ | $T[i]$ | $q$ before | Action | $q$ after |
|:---:|:------:|:----------:|--------|:---------:|
| 0 | `a` | 0 | Match, $q \to 1$ | 1 |
| 1 | `b` | 1 | Match, $q \to 2$ | 2 |
| 2 | `a` | 2 | Match, $q \to 3$ | 3 |
| 3 | `b` | 3 | Match, $q \to 4$ | 4 |
| 4 | `a` | 4 | Match, $q \to 5$ | 5 |
| 5 | `b` | 5 | $P[5]=$`c` $\ne$ `b`. Fall back: $q \to \pi[4]=3$. $P[3]=$`b` $=$ `b`. Match, $q \to 4$ | 4 |
| 6 | `a` | 4 | Match, $q \to 5$ | 5 |
| 7 | `a` | 5 | $P[5]=$`c` $\ne$ `a`. Fall back: $q \to \pi[4]=3$. $P[3]=$`b` $\ne$ `a`. Fall back: $q \to \pi[2]=1$. $P[1]=$`b` $\ne$ `a`. Fall back: $q \to \pi[0]=0$. $P[0]=$`a` $=$ `a`. Match, $q \to 1$ | 1 |
| 8 | `b` | 1 | Match, $q \to 2$ | 2 |
| 9 | `a` | 2 | Match, $q \to 3$ | 3 |
| 10 | `b` | 3 | Match, $q \to 4$ | 4 |
| 11 | `a` | 4 | Match, $q \to 5$ | 5 |
| 12 | `c` | 5 | Match, $q \to 6$ | 6 |
| 13 | `a` | 6 | Match, $q \to 7 = m$. **Match at position $13 - 7 + 1 = 7$.** Fall back: $q \to \pi[6]=1$ | 1 |

The pattern `ababaca` is found at position 7 in the text.

Notice at $i=5$: after matching 5 characters, we discovered a mismatch. Instead of going back to shift 1 and starting over, the failure function told us that the last 3 matched characters (`aba`) form a prefix of the pattern, so we could continue from $q=3$. In terms of shifts, the pattern moved from shift 0 straight to shift $i - q = 5 - 3 = 2$, and shift 1 was ruled out without a single comparison. This is the savings that gives KMP its efficiency.

### Implementation

```typescript
export function computeFailure(pattern: string): number[] {
  const m = pattern.length;
  const failure = new Array<number>(m).fill(0);

  let k = 0;

  for (let i = 1; i < m; i++) {
    while (k > 0 && pattern[k] !== pattern[i]) {
      k = failure[k - 1]!;
    }

    if (pattern[k] === pattern[i]) {
      k++;
    }

    failure[i] = k;
  }

  return failure;
}

export function kmpSearch(text: string, pattern: string): number[] {
  const n = text.length;
  const m = pattern.length;
  const result: number[] = [];

  if (m === 0) return result;
  if (m > n) return result;

  const failure = computeFailure(pattern);

  let q = 0;

  for (let i = 0; i < n; i++) {
    while (q > 0 && pattern[q] !== text[i]) {
      q = failure[q - 1]!;
    }

    if (pattern[q] === text[i]) {
      q++;
    }

    if (q === m) {
      result.push(i - m + 1);
      q = failure[q - 1]!;
    }
  }

  return result;
}
```

### Why KMP is correct

Both procedures rely on one fact: all borders of a prefix of $P$ can be listed using $\pi$ alone.

> **Lemma 20.1 - Borders of borders**
>
> Let $1 \le q \le m$. The lengths of the borders of $P[0 \ldots q-1]$, from the longest to the shortest, are
>
> $$\pi[q-1], \quad \pi[\pi[q-1] - 1], \quad \pi[\pi[\pi[q-1] - 1] - 1], \quad \ldots$$
>
> continuing until the length reaches 0.

_Proof._ Let $x = P[0 \ldots q-1]$, and let $u$ be its longest border, of length $b = \pi[q-1]$. We show that the borders of $x$ shorter than $b$ are exactly the borders of $u$. Let $w$ be a border of $x$ with $|w| < b$. Then $w$ and $u$ are both prefixes of $x$ and $w$ is the shorter one, so $w$ is a prefix of $u$; in the same way, both are suffixes of $x$, so $w$ is a suffix of $u$. Hence $w$ is a border of $u$. Conversely, a border of $u$ is a prefix of $u$, hence of $x$, and a suffix of $u$, hence of $x$ (because $u$ is a suffix of $x$), and it is shorter than $x$, so it is a border of $x$. Therefore, if $b > 0$, the next border of $x$ after $u$ is the longest border of $u = P[0 \ldots b-1]$, of length $\pi[b-1]$, and the same argument applies to $u$ in place of $x$. Each step shortens the border, so the list ends at the empty border. $\square$

**Invariant of KMP-SEARCH:** At the start of the iteration for text index $i$, $q$ is the length of the longest prefix of $P$ that is shorter than $m$ and ends at $T[i-1]$, that is, the largest $k < m$ with $P[0 \ldots k-1] = T[i-k \ldots i-1]$.

- **Initialization.** Before the first iteration ($i = 0$) no text has been read, and $q = 0$.
- **Maintenance.** A prefix of $P$ of length $k + 1$ ends at $T[i]$ exactly when its first $k$ characters end at $T[i-1]$ and $P[k] = T[i]$. So, to find the longest prefix of $P$ that ends at $T[i]$, we try the lengths $k < m$ of the prefixes of $P$ that end at $T[i-1]$, longest first, and stop at the first one with $P[k] = T[i]$; the answer is then $k + 1$, or 0 if there is no such $k$. By the invariant, the longest candidate is $q$. Every shorter candidate is a prefix of $P$ that ends at $T[i-1]$, and therefore a suffix of $T[i-q \ldots i-1] = P[0 \ldots q-1]$, that is, a border of $P[0 \ldots q-1]$. Conversely, every border of $P[0 \ldots q-1]$ ends at $T[i-1]$. By Lemma 20.1, the candidates after $q$ therefore have lengths $\pi[q-1], \pi[\pi[q-1]-1], \ldots, 0$, which is exactly the sequence that the `while` loop walks through. So after the `if`, $q$ is the length of the longest prefix of $P$ that ends at $T[i]$.

  If now $q = m$, the whole pattern ends at $T[i]$: it occurs at shift $i - m + 1$, which is reported. The prefixes of $P$ shorter than $m$ that end at $T[i]$ are then exactly the borders of $P$, so setting $q$ to $\pi[m-1]$ restores the invariant for $i + 1$. If $q < m$, the invariant for $i + 1$ already holds.
- **Termination.** The pattern occurs at shift $s$ exactly when the longest prefix of $P$ ending at $T[s+m-1]$ has length $m$, that is, when $q$ reaches $m$ in the iteration $i = s + m - 1$. So KMP-SEARCH reports every valid shift exactly once, and nothing else.

**COMPUTE-FAILURE** is the same argument applied to the pattern itself. At the start of iteration $i$, $k = \pi[i-1]$ (for $i = 1$, $k = 0 = \pi[0]$, since a single character has only the empty border). As explained above, the nonempty borders of $P[0 \ldots i]$ are exactly the borders of $P[0 \ldots i-1]$, of some length $k'$, that can be extended by the character $P[i]$, that is, with $P[k'] = P[i]$. By Lemma 20.1, the borders of $P[0 \ldots i-1]$ have lengths $\pi[i-1], \pi[\pi[i-1]-1], \ldots, 0$, longest first, which is the sequence the `while` loop walks through. The loop stops at the longest one that can be extended, so after the `if`, $k = \pi[i]$. The loop only reads $\pi[k-1]$ for $k \le i - 1$, which has already been computed.

### Complexity analysis

**Failure function computation.** $O(m)$, with at most $m - 1$ fallbacks, as argued above.

**Search phase.** The same argument applies, with $q$ in place of $k$:

- $q$ starts at 0 and never becomes negative.
- $q$ increases only in the `if`, by exactly 1, at most once per iteration of the `for` loop, so at most $n$ times in total.
- Each fallback in the `while` loop sets $q$ to $\pi[q-1] \le q - 1$, and so does the reset $q \leftarrow \pi[q-1]$ after a match. Each of them decreases $q$ by at least 1.

The total decrease cannot exceed the total increase, so there are at most $n$ fallbacks in the whole search. Each of the $n$ iterations of the `for` loop does $O(1)$ work outside the `while` loop, and each fallback does $O(1)$ work, so the search phase takes $O(n)$ time. Counted in character comparisons: at most $n$ for the fallbacks plus at most two per iteration of the `for` loop, so at most $3n$ in total.

**Total.** $O(n + m)$ in the worst case: $O(m)$ for the failure function plus $O(n)$ for the search, with no assumption about the input. No algorithm can do asymptotically better in the worst case. For example, on $T =$ `aaa...a` and $P =$ `aaa...a`, changing any single character of $T$ or $P$ to `b` changes the output, so every correct algorithm must examine all $n + m$ characters.

**Space.** $O(m)$ for the failure function array, beyond the output array.

### Why KMP is important

KMP is significant not just for its efficiency, but for the ideas it introduces:

1. **The failure function** captures the self-similarity structure of the pattern. This concept appears in many other string algorithms.
2. **Amortized analysis.** A single text character can cause many fallbacks, yet the total over the whole search is at most $n$. The matched length $q$ acts like a bank balance, which the analysis of more advanced data structures calls a **potential**: each increment deposits one unit, each fallback withdraws at least one, and the balance never becomes negative, so the withdrawals cannot exceed the deposits.
3. **Online processing.** KMP processes the text left to right, one character at a time, never moving backward in the text. This makes it suitable for streaming data.

## Comparison and practical considerations

| Criterion | Naive | Rabin-Karp | KMP |
|-----------|:-----:|:----------:|:---:|
| Worst-case time | $O(nm)$ | $O(nm)$ | $O(n+m)$ |
| Expected time | $O(n)$\* | $O(n+m)$\*\* | $O(n+m)$ |
| Extra space | $O(1)$ | $O(1)$ | $O(m)$ |
| Preprocessing | None | $O(m)$ | $O(m)$ |
| Multi-pattern | Run $k$ times | Natural extension (equal lengths) | Run $k$ times\*\*\* |
| Implementation complexity | Trivial | Moderate | Moderate |

\* Over uniformly random text, as shown in the average-case analysis of the naive algorithm.

\*\* When the pattern occurs $O(1)$ times and hash values behave like random numbers; each occurrence adds $O(m)$ for its verification.

\*\*\* The Aho-Corasick algorithm extends KMP to multi-pattern matching in $O(n + m_1 + \cdots + m_k + z)$ time for a fixed alphabet, where $m_1, \ldots, m_k$ are the pattern lengths and $z$ is the number of occurrences reported.

**In practice:**

- For short patterns or one-off searches, the naive algorithm is often the fastest due to its simplicity and cache-friendliness. Library implementations combine it with other methods. V8, the JavaScript engine of Chrome and Node.js, implements `indexOf` with a plain character-by-character scan for short patterns and switches to Boyer-Moore-Horspool and Boyer-Moore (see below) for longer ones. The C library glibc uses, for patterns longer than 256 characters, the Two-Way algorithm of Crochemore and Perrin, which, like KMP, runs in linear time in the worst case, but needs only constant extra space.
- Rabin-Karp shines when searching for **multiple patterns simultaneously** or when the alphabet is small and patterns are long (making hashing effective).
- KMP is the right choice when **worst-case guarantees** matter (e.g., processing untrusted input where an adversary might craft pathological text/pattern combinations).

### Beyond this chapter

The string matching algorithms presented here search for exact occurrences of a fixed pattern. Important extensions include:

- **Boyer-Moore** and its variants (bad-character and good-suffix heuristics): often the fastest in practice for single-pattern search on natural language text, achieving sublinear average time.
- **Aho-Corasick**: extends KMP to match multiple patterns simultaneously by building a trie (Chapter 19) of the patterns augmented with failure links.
- **Suffix arrays and suffix trees** (introduced in Chapter 19): preprocess the text rather than the pattern. After $O(n)$ or $O(n \log n)$ construction, they decide whether $P$ occurs in $O(m)$ or $O(m + \log n)$ time, and list all $z$ occurrences in $O(z)$ more.
- **Approximate matching**: finding occurrences that are within a given edit distance of the pattern, which connects to the dynamic programming techniques of Chapter 16.

## Summary

The string matching problem — finding all occurrences of a pattern $P$ of length $m$ in a text $T$ of length $n$ — admits several algorithmic approaches.

The **naive algorithm** checks each of the $n - m + 1$ possible shifts by comparing characters one by one, taking $O(nm)$ time in the worst case. It requires no preprocessing and no extra space, making it suitable for short patterns or large alphabets where mismatches occur quickly.

The **Rabin-Karp algorithm** improves on the naive approach by using a rolling hash to filter out non-matching shifts in $O(1)$ time each. Only when hashes match does it verify character by character. When hash values behave like random numbers and the pattern occurs only a few times, the expected running time is $O(n + m)$; each occurrence adds $O(m)$ for its verification, and the worst case remains $O(nm)$. Its main strength is easy extension to multi-pattern search.

The **Knuth-Morris-Pratt algorithm** achieves $O(n + m)$ time in the worst case by preprocessing the pattern into a failure function that encodes its self-similarity structure. When a mismatch occurs, the failure function determines exactly how far to shift the pattern without missing any potential matches and without moving backward in the text. The failure function computation and the search each use an elegant amortized argument: a counter that increases by at most 1 per step and decreases by at least 1 on every fallback, bounding the total work.

These three algorithms illustrate a progression of ideas — from brute force to hashing to finite automaton-like preprocessing — that recur throughout algorithm design. The choice among them in practice depends on the use case: naive for simplicity, Rabin-Karp for multi-pattern search, and KMP when worst-case guarantees matter.

## Exercises

**Exercise 20.1.** Trace the naive string matching algorithm on $T =$ `aabaabaaab` and $P =$ `aab`, and count the character comparisons it makes. Then trace KMP on the same input and count the comparisons that `kmpSearch` makes, counting every comparison of a pattern character with a text character, both in the `while` condition and in the `if`. Which algorithm makes fewer comparisons on this input, and why? Finally, find both counts as functions of $n$ and $m$ for $T =$ `aaa...a` ($n$ characters) and $P =$ `aa...ab` ($m$ characters), and explain when KMP saves work.

**Exercise 20.2.** Compute the failure function for the pattern `aabaabaaa`. Show the $\pi$ table and trace through the computation step by step. Verify your answer by checking that each $\pi[j]$ correctly identifies the longest proper prefix of $P[0 \ldots j]$ that is also a suffix.

**Exercise 20.3.** The Rabin-Karp algorithm uses a prime modulus $q$ to reduce hash collisions. What happens if $q$ is too small? Using character codes as `rabinKarp` does, but with $q = 3$ and $d = 2$, construct a concrete example in which $T$ and $P$ have no character in common, yet every window of $T$ has the same hash as $P$. How does the algorithm handle this situation, and what does it cost?

**Exercise 20.4.** Modify the KMP algorithm to find only the **first** occurrence of the pattern and return immediately. Then modify it to find the **last** occurrence. What are the time complexities of your modified versions?

**Exercise 20.5.** A **circular string** is one where the end wraps around to the beginning: the circular string `abcd` contains the substring `dab`. Describe how to use any of the string matching algorithms in this chapter to search for a pattern in a circular string of length $n$. What is the time complexity?

(_Hint: consider searching in $T \| T$ — the text concatenated with itself — but be careful about reporting duplicate matches._)
