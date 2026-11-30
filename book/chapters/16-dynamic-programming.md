# Dynamic Programming

_Two powerful algorithm design paradigms frame this chapter. Divide-and-conquer (Chapter 3) breaks a problem into independent subproblems. Greedy algorithms build solutions by making locally optimal choices; we saw them at work in Dijkstra's, Prim's, and Kruskal's algorithms (Chapters 13 and 14), and Chapter 17 studies them as a general technique. Dynamic programming (DP) occupies the territory between them. Like divide-and-conquer, it solves problems by combining solutions to subproblems. But unlike divide-and-conquer, those subproblems **overlap** — the same subproblem is needed by many larger subproblems. Instead of recomputing these answers, DP saves them in a table and reuses them, trading space for an often dramatic reduction in time. We have already used this idea once: the Floyd-Warshall algorithm of Chapter 13 is a dynamic program. In this chapter we develop a systematic approach to dynamic programming and apply it to seven classic problems: Fibonacci numbers, coin change, longest common subsequence, edit distance, 0/1 knapsack, matrix chain multiplication, and the longest increasing subsequence._

## When does dynamic programming apply?

A problem is amenable to dynamic programming when it exhibits two properties:

1. **Optimal substructure.** An optimal solution to the problem contains optimal solutions to its subproblems. For example, if the shortest path from $A$ to $C$ passes through $B$, then the sub-path from $A$ to $B$ must itself be a shortest path from $A$ to $B$. The argument is called **cut and paste**: if there were a shorter path from $A$ to $B$, we could cut the sub-path out and paste the shorter one in, obtaining a path from $A$ to $C$ shorter than the shortest one, which is impossible. For each optimization problem in this chapter we prove optimal substructure with an argument of this kind.

2. **Overlapping subproblems.** The recursive decomposition of the problem leads to the same subproblems being solved many times. If every subproblem were solved only once, there would be nothing to save — and a straightforward divide-and-conquer approach would suffice.

When both properties hold, we can avoid redundant computation by storing subproblem solutions in a table and looking them up rather than recomputing them.

## Memoization vs tabulation

There are two standard ways to implement dynamic programming:

### Top-down with memoization

Start from the original problem and recurse. Before computing a subproblem, check whether its solution is already cached. If so, return the cached value; otherwise, compute it, cache it, and return it. This approach is sometimes called **memoization** (from "memo" — a note to oneself). We introduced it briefly at the end of Chapter 3.

Advantages:

- Only solves subproblems that are actually needed.
- The recursive structure mirrors the mathematical recurrence directly.

Disadvantages:

- Recursion overhead (call stack).
- Possible stack overflow on very deep recursions.

### Bottom-up with tabulation

Solve subproblems in an order such that when we need a subproblem's solution, it has already been computed. Typically this means solving subproblems from "smallest" to "largest" using iterative loops and storing results in an array or table.

Advantages:

- No recursion overhead.
- Constant per-subproblem overhead.
- Often allows space optimization (keeping only the last row or two of the table).

Disadvantages:

- Must determine a valid computation order in advance.
- May compute subproblems that are not needed for the final answer.

In practice, bottom-up tabulation is more common because it avoids stack overhead and enables space optimizations. We use it for most examples in this chapter.

## A systematic approach to DP

For each problem in this chapter, we follow a five-step recipe:

1. **Define subproblems.** Characterize the space of subproblems in terms of one or more indices (or parameters).
2. **Write the recurrence.** Express the solution to a subproblem in terms of solutions to smaller subproblems, and argue that the recurrence is correct. For an optimization problem, this argument is where optimal substructure is used.
3. **Identify base cases.** Determine the values of the smallest subproblems directly.
4. **Determine computation order.** Choose an order in which to fill the table so that dependencies are satisfied.
5. **Recover the solution.** Extract the answer from the table, and optionally backtrack to find the actual solution (not just its value).

## Fibonacci numbers: the introductory example

The Fibonacci sequence is defined by:

$$F(0) = 0, \quad F(1) = 1, \quad F(n) = F(n-1) + F(n-2) \quad \text{for } n \geq 2$$

This is the simplest illustration of how DP transforms an exponential algorithm into a linear one.

### Naive recursion

Directly translating the recurrence into code gives the function `mystery` of Exercise 1.5, with a check for negative input:

```typescript
export function fibNaive(n: number): number {
  if (n < 0) throw new RangeError('n must be non-negative');
  if (n <= 1) return n;
  return fibNaive(n - 1) + fibNaive(n - 2);
}
```

The recursion tree for $F(5)$ shows massive redundancy:

```
                    F(5)
                  /      \
              F(4)        F(3)
            /     \       /   \
         F(3)    F(2)  F(2)  F(1)
        /   \   /  \   /  \
     F(2) F(1) F(1) F(0) F(1) F(0)
     / \
  F(1) F(0)
```

$F(3)$ is computed twice, $F(2)$ three times, and so on. The total number of calls grows exponentially because the same subproblems are solved over and over. To see how fast, let $C(n)$ be the number of calls that `fibNaive(n)` makes, counting itself. Then $C(0) = C(1) = 1$ and $C(n) = 1 + C(n-1) + C(n-2)$ for $n \geq 2$. Adding 1 to both sides gives

$$C(n) + 1 = \bigl(C(n-1) + 1\bigr) + \bigl(C(n-2) + 1\bigr),$$

so $C(n) + 1$ satisfies the Fibonacci recurrence, starting from $C(0) + 1 = C(1) + 1 = 2$. These are twice the values $F(1) = F(2) = 1$, so by induction $C(n) + 1 = 2F(n+1)$, that is,

$$C(n) = 2F(n+1) - 1.$$

For $n = 5$ this gives $2 \cdot 8 - 1 = 15$, the number of nodes in the tree above. To bound $F$, note that $F(n-2) \leq F(n-1)$ for $n \geq 2$, so $2F(n-2) \leq F(n) \leq 2F(n-1)$. Applying the upper bound repeatedly until we reach $F(1) = 1$, and the lower bound until we reach $F(1) = 1$ or $F(2) = 1$ (which takes $\lfloor (n-1)/2 \rfloor$ steps of 2), gives

$$2^{\lfloor (n-1)/2 \rfloor} \leq F(n) \leq 2^{n-1} \quad \text{for } n \geq 1.$$

Each call does a constant amount of work besides its recursive calls, so the running time of `fibNaive` is $\Theta(F(n+1))$: it is $O(2^n)$ and $\Omega(2^{n/2})$, exponential in $n$.

### Top-down with memoization

Adding a cache eliminates the redundancy:

```typescript
export function fibMemo(n: number): number {
  if (n < 0) throw new RangeError('n must be non-negative');

  const memo = new Map<number, number>();

  function fib(k: number): number {
    if (k <= 1) return k;
    const cached = memo.get(k);
    if (cached !== undefined) return cached;
    const result = fib(k - 1) + fib(k - 2);
    memo.set(k, result);
    return result;
  }

  return fib(n);
}
```

Now each subproblem $F(k)$ with $2 \leq k \leq n$ is computed only once: the first call `fib(k)` computes and stores it, and every later call `fib(k)` returns the stored value. Each of these $n - 1$ computations makes two calls, so for $n \geq 1$ the function `fib` is called $1 + 2(n-1) = 2n - 1$ times in total. Each call does a constant amount of work besides its recursive calls, because a `Map` lookup or insertion takes expected $O(1)$ time (Chapter 8). The expected total time is therefore $\Theta(n)$; an array indexed by $k$ instead of a `Map` would make the bound hold in the worst case. The space is $\Theta(n)$: the memo holds $n - 1$ entries, and the recursion reaches depth $n$ (`fib(n)` calls `fib(n - 1)`, which calls `fib(n - 2)`, and so on down to `fib(1)`). Because of that depth, `fibMemo` runs into the stack limit discussed in Chapter 3: in Node.js, `fibMemo(20000)` throws a `RangeError` (maximum call stack size exceeded).

### Bottom-up with tabulation

We can go further by eliminating the recursion entirely. Since $F(n)$ only depends on $F(n-1)$ and $F(n-2)$, we need to store only two values at any time:

```typescript
export function fibTabulated(n: number): number {
  if (n < 0) throw new RangeError('n must be non-negative');
  if (n <= 1) return n;

  let prev2 = 0;
  let prev1 = 1;

  for (let i = 2; i <= n; i++) {
    const current = prev1 + prev2;
    prev2 = prev1;
    prev1 = current;
  }

  return prev1;
}
```

The loop maintains the invariant that, after the iteration for $i$, `prev1` $= F(i)$ and `prev2` $= F(i-1)$. Before the first iteration, `prev1` $= F(1)$ and `prev2` $= F(0)$, as if the iteration for $i = 1$ had just finished. The iteration for $i$ computes `current` $= F(i-1) + F(i-2) = F(i)$ and shifts the two values, which restores the invariant. After the iteration for $i = n$, `prev1` $= F(n)$.

**Complexity.** Time $\Theta(n)$ ($n - 1$ iterations of constant work), space $O(1)$.

The progression from exponential time to $\Theta(n)$ time with $O(1)$ space is the essence of dynamic programming.

A practical caveat applies to all three functions: they compute with JavaScript `number`s, which represent integers exactly only up to $2^{53} - 1$ (`Number.MAX_SAFE_INTEGER`). $F(78)$ is the largest Fibonacci number below that limit, so the results are exact only for $n \leq 78$; from $n = 1477$ on, the result overflows to `Infinity`. Exact values for larger $n$ require `bigint`, and additions of such long numbers are no longer the constant-time operations our analysis assumes.

## Coin change

The **coin change problem** has two variants. In both, we are given denominations $d_1, d_2, \ldots, d_k$, which are distinct positive integers, and a target amount $A$, which is a non-negative integer, and we may use any number of coins of each denomination.

1. **Minimum coins:** Find the fewest coins that sum to $A$.
2. **Count ways:** Count the number of distinct combinations of coins that sum to $A$. A combination says how many coins of each denomination are used, not in which order.

### Minimum coins

**Sub-problems.** For $0 \leq i \leq A$, let $dp[i]$ be the minimum number of coins needed to make amount $i$, or $\infty$ if amount $i$ cannot be made with the given denominations.

**Recurrence.** For $1 \leq i \leq A$,

$$dp[i] = \min_{j \,:\, d_j \leq i} \left( dp[i - d_j] + 1 \right),$$

where the minimum over an empty set (no coin fits) is $\infty$. In words: we try every coin $d_j$ that fits as the last coin, and add one to the best way to make the rest.

**Base case.** $dp[0] = 0$ (zero coins to make amount zero).

**Computation order.** Fill $dp[1], dp[2], \ldots, dp[A]$ in increasing order. Every term $dp[i - d_j]$ has a smaller index than $i$, because $d_j \geq 1$.

**Why the recurrence is correct.** Suppose amount $i \geq 1$ can be made. Take a way to make it with the fewest coins, $dp[i]$ of them, and let $d_j$ be any coin in it. The other $dp[i] - 1$ coins make $i - d_j$, and they must be a way to make $i - d_j$ with the fewest coins: if $i - d_j$ could be made with fewer, adding the coin $d_j$ would make $i$ with fewer than $dp[i]$ coins (cut and paste). So the term for this $j$ equals $dp[i]$. No term is smaller than $dp[i]$, because every finite term $dp[i - d_j] + 1$ counts the coins of an actual way to make $i$. If $i$ cannot be made, then no $i - d_j$ can be made either (adding the coin $d_j$ would make $i$), so every term is $\infty$.

```typescript
export function minCoinChange(
  denominations: number[],
  amount: number,
): MinCoinsResult {
  if (amount < 0) throw new RangeError('amount must be non-negative');
  if (amount === 0) return { minCoins: 0, coins: [] };

  const dp = new Array<number>(amount + 1).fill(Infinity);
  const parent = new Array<number>(amount + 1).fill(-1);

  dp[0] = 0;

  for (let i = 1; i <= amount; i++) {
    for (const coin of denominations) {
      if (coin <= i && dp[i - coin]! + 1 < dp[i]!) {
        dp[i] = dp[i - coin]! + 1;
        parent[i] = coin;
      }
    }
  }

  if (dp[amount] === Infinity) {
    return { minCoins: -1, coins: [] };
  }

  // Backtrack to recover the coins used.
  const coins: number[] = [];
  let remaining = amount;
  while (remaining > 0) {
    coins.push(parent[remaining]!);
    remaining -= parent[remaining]!;
  }

  return { minCoins: dp[amount]!, coins };
}
```

The value $\infty$ is JavaScript's `Infinity`, and an amount that cannot be made is reported as `minCoins: -1`. The array `parent` records, for each amount $i$, the coin that attained the minimum (the first such coin in the order of `denominations`, because the comparison is strict). The backtracking loop starts from $A$ and repeatedly subtracts `parent[remaining]`. Each step moves from an amount whose $dp$ value is $c$ to one whose $dp$ value is $c - 1$, so after $dp[A]$ steps it reaches amount 0, having collected $dp[A]$ coins that sum to $A$.

**Example.** Denominations $[1, 5, 6]$, amount $A = 11$. Filling the table in increasing order of $i$ gives:

| $i$ | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|-----|---|---|---|---|---|---|---|---|---|---|----|----|
| $dp[i]$ | 0 | 1 | 2 | 3 | 4 | 1 | 1 | 2 | 3 | 4 | 2 | 2 |
| `parent[i]` | -1 | 1 | 1 | 1 | 1 | 5 | 6 | 1 | 1 | 1 | 5 | 5 |

For instance, $dp[10] = \min(dp[9] + 1,\; dp[5] + 1,\; dp[4] + 1) = \min(5, 2, 5) = 2$, attained by the coin 5. Backtracking from 11 takes the coin `parent[11]` $= 5$, then `parent[6]` $= 6$, and returns the coins $[5, 6]$.

The greedy rule "take the largest coin that fits, and repeat" would also pick $6 + 5 = 11$ (2 coins), which happens to be optimal. For amount 10, however, greedy picks $6 + 1 + 1 + 1 + 1 = 10$ (5 coins), while the optimal is $5 + 5 = 10$ (2 coins), the value $dp[10]$ in the table. Dynamic programming always finds the minimum.

**Complexity.** The nested loops perform $A \cdot k$ iterations of constant work, where $A$ is the amount and $k$ is the number of denominations, and the backtracking takes $dp[A] \leq A$ steps. The time is therefore $\Theta(A \cdot k)$ (for $k \geq 1$), and the arrays `dp` and `parent` take $\Theta(A)$ space.

This running time is polynomial in the numeric *value* of $A$, but not in the size of the input. In Chapter 2 we took the number $n$ itself as the input size of the Sieve of Eratosthenes, which is a convenient choice there. When we ask whether an algorithm runs in polynomial time, as Chapter 21 does, the input size is the number of bits needed to write the input down, and the amount $A$ takes only about $\log_2 A$ bits. An amount written with $b$ bits can be as large as $2^b - 1$, so measured in $b$ the running time $\Theta(A \cdot k)$ can be exponential. A running time that is bounded by a polynomial in the input size and the largest numeric value in the input, but not necessarily by a polynomial in the input size alone, is called **pseudo-polynomial**. Such an algorithm is fast as long as the numbers stay moderate. We return to this distinction with the knapsack problem below.

### Counting the number of ways

To count the number of distinct **combinations** (not permutations) that sum to $A$, we iterate denominations in the outer loop to avoid counting the same combination multiple times. To see why this works, we first write the recurrence with the denominations as an explicit parameter.

**Sub-problems.** For $0 \leq t \leq k$ and $0 \leq i \leq A$, let $N(t, i)$ be the number of combinations of coins from the first $t$ denominations $d_1, \ldots, d_t$ that sum to $i$.

**Recurrence.** For $t \geq 1$,

$$N(t, i) = \begin{cases} N(t-1, i) & \text{if } d_t > i \\ N(t-1, i) + N(t, i - d_t) & \text{otherwise} \end{cases}$$

**Base cases.** $N(0, 0) = 1$ (the empty combination) and $N(0, i) = 0$ for $i \geq 1$.

**Why the recurrence is correct.** In a counting problem the recurrence must count every combination exactly once. A combination of coins from $d_1, \ldots, d_t$ that sums to $i$ either contains no coin $d_t$, and these are counted by $N(t-1, i)$, or it contains at least one. Removing one coin $d_t$ from a combination of the second kind leaves a combination of coins from $d_1, \ldots, d_t$ that sums to $i - d_t$, and adding a coin $d_t$ undoes the removal, so there are exactly $N(t, i - d_t)$ combinations of the second kind. No combination is of both kinds, so the two counts add up. Here we use that the denominations are distinct: if the value 1 were listed twice, `countCoinChange([1, 1], 2)` would return 3 instead of 1.

The implementation stores one row $N(t, \cdot)$ of this table at a time, in an array `dp` indexed by the amount:

```typescript
export function countCoinChange(
  denominations: number[],
  amount: number,
): number {
  if (amount < 0) throw new RangeError('amount must be non-negative');

  const dp = new Array<number>(amount + 1).fill(0);
  dp[0] = 1; // one way to make 0: use no coins

  for (const coin of denominations) {
    for (let i = coin; i <= amount; i++) {
      dp[i] = dp[i]! + dp[i - coin]!;
    }
  }

  return dp[amount]!;
}
```

Before the pass for the $t$-th denomination `coin` $= d_t$, `dp[i]` holds $N(t-1, i)$ for every $i$; initially this is the base case $N(0, i)$. The pass leaves `dp[i]` unchanged for $i < d_t$, as the first case of the recurrence requires. It visits the other amounts in increasing order, so when it updates `dp[i]`, the entry `dp[i - coin]` has already been updated in this pass and holds $N(t, i - d_t)$, while `dp[i]` itself still holds $N(t-1, i)$. The sum stored is therefore $N(t, i)$, and after the last pass `dp[A]` $= N(k, A)$.

**Example.** Denominations $[1, 2, 5]$, amount 5. The array `dp` evolves as follows:

| After the pass for | `dp[0]` | `dp[1]` | `dp[2]` | `dp[3]` | `dp[4]` | `dp[5]` |
|--------------------|---------|---------|---------|---------|---------|---------|
| (initial)          | 1       | 0       | 0       | 0       | 0       | 0       |
| coin 1             | 1       | 1       | 1       | 1       | 1       | 1       |
| coin 2             | 1       | 1       | 2       | 2       | 3       | 3       |
| coin 5             | 1       | 1       | 2       | 2       | 3       | 4       |

The four combinations that make 5 are $1+1+1+1+1$, $1+1+1+2$, $1+2+2$, and $5$.

**Complexity.** Each of the $k$ passes performs at most $A$ constant-time updates, so the time is $O(A \cdot k)$, plus $\Theta(A)$ to initialize the array; the space is $\Theta(A)$. Like the minimum-coins algorithm, this is pseudo-polynomial.

The key subtlety is the loop order. If we iterated amounts in the outer loop and denominations in the inner loop, we would count permutations ($1 + 2$ and $2 + 1$ as separate), not combinations. That version computes $S(i) = \sum_{j \,:\, d_j \leq i} S(i - d_j)$ with $S(0) = 1$, which classifies sequences of coins by their last coin, so every ordering of a combination is counted separately. For denominations $[1, 2]$ and amount 3 it returns 3 (for $1+1+1$, $1+2$, and $2+1$) instead of 2.

## Longest common subsequence

Given two sequences $X = \langle x_1, \ldots, x_m \rangle$ and $Y = \langle y_1, \ldots, y_n \rangle$, a **common subsequence** is a sequence that appears (in order, but not necessarily contiguously) in both $X$ and $Y$. Formally, $Z = \langle z_1, \ldots, z_\ell \rangle$ is a **subsequence** of $X$ if there are positions $p_1 < p_2 < \cdots < p_\ell$ such that $x_{p_r} = z_r$ for $r = 1, \ldots, \ell$; for example, BCD is a subsequence of ABCBDAB. The **longest common subsequence** (LCS) problem asks for a common subsequence of maximum length. There may be several, so we speak of *an* LCS.

**Applications.** LCS is fundamental in:

- **`diff` utilities** — computing the minimal set of changes between two files.
- **Bioinformatics** — comparing DNA, RNA, or protein sequences.
- **Version control** — finding differences between file versions.

### The DP formulation

**Sub-problems.** For $0 \leq i \leq m$ and $0 \leq j \leq n$, let $dp[i][j]$ be the length of an LCS of the prefixes $X[1..i] = \langle x_1, \ldots, x_i \rangle$ and $Y[1..j] = \langle y_1, \ldots, y_j \rangle$. A prefix of length 0 is empty. The answer is $dp[m][n]$.

**Recurrence.** For $i, j \geq 1$,

$$dp[i][j] = \begin{cases} dp[i-1][j-1] + 1 & \text{if } x_i = y_j \\ \max(dp[i-1][j],\; dp[i][j-1]) & \text{otherwise} \end{cases}$$

**Base cases.** $dp[0][j] = dp[i][0] = 0$ for all $i, j$.

**Computation order.** Fill the table row by row, left to right. Each entry depends on two entries of the previous row, $dp[i-1][j-1]$ and $dp[i-1][j]$, and on its left neighbour $dp[i][j-1]$, all of which are filled before it.

The intuition: if the last elements match, we can pair them with each other, include them, and recurse on the remaining prefixes. If they do not match, at least one of them is not used, so we try dropping the last element from each sequence and take the better result.

**Why the recurrence is correct.** Let $i, j \geq 1$, and let $Z$ be an LCS of $X[1..i]$ and $Y[1..j]$, of length $L = dp[i][j]$. If $L \geq 1$, fix positions where $Z$ occurs in each sequence; its last element $z_L$ then sits at some position $p \leq i$ of $X$ and some position $q \leq j$ of $Y$, with $x_p = y_q = z_L$.

- If $x_i = y_j$: appending $x_i$ to any common subsequence of $X[1..i-1]$ and $Y[1..j-1]$ gives a common subsequence of $X[1..i]$ and $Y[1..j]$, so $dp[i][j] \geq dp[i-1][j-1] + 1$. In particular $L \geq 1$. Conversely, the first $L - 1$ elements of $Z$ occur before positions $p$ and $q$, so they form a common subsequence of $X[1..i-1]$ and $Y[1..j-1]$, and $L - 1 \leq dp[i-1][j-1]$.
- If $x_i \neq y_j$: a common subsequence of shorter prefixes is also one of $X[1..i]$ and $Y[1..j]$, so $dp[i][j] \geq \max(dp[i-1][j], dp[i][j-1])$. Conversely, if $L = 0$ there is nothing to prove. Otherwise $p = i$ and $q = j$ cannot both hold, because $x_p = y_q$. If $p < i$, then $Z$ is a common subsequence of $X[1..i-1]$ and $Y[1..j]$; if $q < j$, it is one of $X[1..i]$ and $Y[1..j-1]$. Either way $L \leq \max(dp[i-1][j], dp[i][j-1])$.

This is the optimal substructure of the problem: an LCS of two prefixes, with its last element removed if $x_i = y_j$, is an LCS of shorter prefixes.

```typescript
export function lcs<T>(a: readonly T[], b: readonly T[]): LCSResult<T> {
  const m = a.length;
  const n = b.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0),
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i]![j] = dp[i - 1]![j - 1]! + 1;
      } else {
        dp[i]![j] = Math.max(dp[i - 1]![j]!, dp[i]![j - 1]!);
      }
    }
  }

  // Backtrack to recover the subsequence.
  const subsequence: T[] = [];
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) {
      subsequence.push(a[i - 1]!);
      i--;
      j--;
    } else if (dp[i - 1]![j]! > dp[i]![j - 1]!) {
      i--;
    } else {
      j--;
    }
  }
  subsequence.reverse();

  return { length: dp[m]![n]!, subsequence };
}
```

The arrays are 0-based, so the element $x_i$ is `a[i - 1]` and $y_j$ is `b[j - 1]`. Elements are compared with `===`, which suits strings and numbers.

The backtracking loop starts at $dp[m][n]$ and retraces the choices of the recurrence. If $x_i = y_j$, it records that element and moves diagonally to $(i-1, j-1)$. Otherwise it moves to the neighbour with the larger value, up to $(i-1, j)$ or left to $(i, j-1)$, and moves left on a tie. A diagonal move decreases the entry by 1, and a move to the larger neighbour keeps it the same, because in that case $dp[i][j]$ is the maximum of the two neighbours. The loop stops on row 0 or column 0, where the entry is 0, so it records exactly $dp[m][n]$ elements. Their positions decrease in both sequences, so, reversed, they form a common subsequence of length $dp[m][n]$: an LCS.

**Complexity.** Filling the table takes $\Theta(mn)$ time ($mn$ entries, each computed in constant time), and the backtracking takes at most $m + n$ steps, because each step decreases $i$, $j$, or both. The table takes $\Theta(mn)$ space.

**Example.** For $X = \text{ABCBDAB}$ and $Y = \text{BDCABA}$ (the example used in CLRS), the LCS has length 4. The table below shows $dp[i][j]$; row $i$ is labelled with $i$ and $x_i$, column $j$ with $j$ and $y_j$. The entries in bold are the ones the backtracking loop visits.

|         | 0 | 1 B   | 2 D   | 3 C   | 4 A   | 5 B   | 6 A   |
|---------|---|-------|-------|-------|-------|-------|-------|
| **0**   | 0 | 0     | 0     | 0     | 0     | 0     | 0     |
| **1 A** | 0 | 0     | 0     | 0     | 1     | 1     | 1     |
| **2 B** | 0 | 1     | 1     | 1     | 1     | 2     | 2     |
| **3 C** | 0 | 1     | 1     | 2     | 2     | 2     | 2     |
| **4 B** | 0 | **1** | 1     | 2     | 2     | 3     | 3     |
| **5 D** | 0 | 1     | **2** | **2** | 2     | 3     | 3     |
| **6 A** | 0 | 1     | 2     | 2     | **3** | 3     | 4     |
| **7 B** | 0 | 1     | 2     | 2     | 3     | **4** | **4** |

The loop starts at $(7, 6)$, where $x_7 = \text{B} \neq \text{A} = y_6$ and both neighbours hold 4, so it moves left. At $(7, 5)$, $(6, 4)$, $(5, 2)$, and $(4, 1)$ the elements match (B, A, D, B), and at $(5, 3)$ the two neighbours tie at 2 and the loop moves left again. It stops at $(3, 0)$ and returns BDAB. BCBA and BCAB are LCSs too; a loop that moved up on ties, as the one in CLRS does, would return BCBA.

### Space optimization

If we only need the LCS **length** (not the actual subsequence), we can reduce space to $O(\min(m, n))$ by keeping only two rows of the table at a time: the previous row and the current row. This suffices because each entry depends only on these two rows; to get the minimum, we let the columns correspond to the shorter sequence. The backtracking, however, needs the whole table.

## Edit distance

The **edit distance** (or **Levenshtein distance**) between two strings $a$ and $b$ is the minimum number of single-character operations needed to transform $a$ into $b$. The allowed operations are:

- **Insert** a character into $a$.
- **Delete** a character from $a$.
- **Substitute** one character in $a$ with another.

Edit distance is closely related to LCS — in fact, the edit distance between two strings of lengths $m$ and $n$ is $m + n - 2 \cdot \text{LCS}(a, b)$ when only insertions and deletions are allowed. With substitutions, the relationship is more nuanced.

**Applications.** Edit distance is used in spell checkers, DNA sequence alignment, natural language processing, and fuzzy string matching.

### The DP formulation

**Sub-problems.** Let $m$ and $n$ be the lengths of $a$ and $b$, and write $a_i$ for the $i$-th character of $a$ and $a[1..i]$ for its prefix of length $i$, as we did for LCS. For $0 \leq i \leq m$ and $0 \leq j \leq n$, let $dp[i][j]$ be the edit distance between $a[1..i]$ and $b[1..j]$. The answer is $dp[m][n]$.

**Recurrence.** For $i, j \geq 1$,

$$dp[i][j] = \begin{cases} dp[i-1][j-1] & \text{if } a_i = b_j \\ 1 + \min\bigl(dp[i-1][j],\; dp[i][j-1],\; dp[i-1][j-1]\bigr) & \text{otherwise} \end{cases}$$

The three terms in the minimum correspond to:

- $dp[i-1][j] + 1$: delete $a_i$.
- $dp[i][j-1] + 1$: insert $b_j$.
- $dp[i-1][j-1] + 1$: substitute $a_i$ with $b_j$.

**Base cases.** $dp[i][0] = i$ (delete all characters from $a$) and $dp[0][j] = j$ (insert all characters of $b$).

**Computation order.** Row by row, left to right, as for LCS: each entry depends on $dp[i-1][j-1]$, $dp[i-1][j]$, and $dp[i][j-1]$.

**Why the recurrence is correct.** It helps to picture a sequence of edits as an **alignment** of the two strings: we write $a$ above $b$ and insert gaps (shown as `-`) into both so that the two rows have equal length, without ever putting two gaps in one column. For example, here is an alignment of `kitten` and `sitting`:

```
k i t t e n -
s i t t i n g
```

Each column holds two characters, which is a match if they are equal and a substitution if not; or a character of $a$ above a gap, which is a deletion; or a gap above a character of $b$, which is an insertion. The **cost** of an alignment is the number of columns that are not matches; the alignment above costs 3. An alignment of cost $c$ describes a sequence of $c$ operations that turns $a$ into $b$. Conversely, any sequence of operations that turns $a$ into $b$ can be turned into an alignment whose cost is no larger (see the box below). So the edit distance is the minimum cost of an alignment.

Now take an alignment of $a[1..i]$ and $b[1..j]$ of minimum cost, for $i, j \geq 1$. Its last column is $a_i$ above $b_j$, or $a_i$ above a gap, or a gap above $b_j$. Removing that column leaves an alignment of $a[1..i-1]$ and $b[1..j-1]$, of $a[1..i-1]$ and $b[1..j]$, or of $a[1..i]$ and $b[1..j-1]$, respectively. The remaining alignment must have minimum cost for its pair of prefixes: if a cheaper one existed, we could put it in place of the remaining alignment (cut and paste) and obtain a cheaper alignment of $a[1..i]$ and $b[1..j]$. Conversely, each of the three possibilities, a minimum-cost alignment of the shorter prefixes followed by the corresponding column, is an actual alignment of $a[1..i]$ and $b[1..j]$. Trying all three possibilities for the last column therefore gives

$$dp[i][j] = \min\bigl(dp[i-1][j-1] + \text{sub}(i, j),\; dp[i-1][j] + 1,\; dp[i][j-1] + 1\bigr),$$

where $\text{sub}(i, j)$ is 0 if $a_i = b_j$ and 1 otherwise. When $a_i \neq b_j$, this is the second line of the recurrence. When $a_i = b_j$, the first term $dp[i-1][j-1]$ is the smallest of the three, because $dp[i-1][j-1] \leq dp[i-1][j] + 1$ (to turn $a[1..i-1]$ into $b[1..j-1]$, we can turn it into $b[1..j]$ and delete the last character) and $dp[i-1][j-1] \leq dp[i][j-1] + 1$ (we can append $a_i$ to $a[1..i-1]$ and then turn $a[1..i]$ into $b[1..j-1]$). So the first line of the recurrence is correct too.

> **Why can any sequence of edits be turned into an alignment?**
>
> This box completes the argument above and can be skipped; the conclusion to keep is that the edit distance equals the minimum cost of an alignment. A sequence of operations may edit the same position several times, or insert a character and delete it later, so it is not obvious that it corresponds to an alignment. Follow each character of $a$ through the sequence. It is either deleted at some point, or it survives, possibly changed by substitutions, to become some character of $b$. Insertions and deletions never change the relative order of the characters that remain, and substitutions do not move characters, so the surviving characters of $a$ end up in $b$ in their original order. Now build an alignment: put each surviving character of $a$ in a column above the character of $b$ it became, each deleted character of $a$ above a gap, and each remaining character of $b$ (which was created by an insertion) below a gap, keeping both rows in order. Each deletion column accounts for a different delete operation, each insertion column for a different insert operation, and each column whose two characters differ for at least one substitution applied to that character. So the cost of the alignment is at most the number of operations.

```typescript
export function editDistance(a: string, b: string): EditDistanceResult {
  const m = a.length;
  const n = b.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0),
  );

  for (let i = 0; i <= m; i++) dp[i]![0] = i;
  for (let j = 0; j <= n; j++) dp[0]![j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i]![j] = dp[i - 1]![j - 1]!;
      } else {
        dp[i]![j] =
          1 +
          Math.min(
            dp[i - 1]![j]!,      // delete
            dp[i]![j - 1]!,      // insert
            dp[i - 1]![j - 1]!,  // substitute
          );
      }
    }
  }

  // ... backtrack to recover operations ...

  return { distance: dp[m]![n]!, operations };
}
```

**Complexity.** Filling the table takes $\Theta(mn)$ time ($mn$ entries, each computed in constant time, after $\Theta(m + n)$ for the base cases), and recovering the edit script, described below, takes at most $m + n$ steps. The table takes $\Theta(mn)$ space.

**Example.** `kitten` → `sitting` requires 3 operations:

1. Substitute `k` → `s` (`sitten`)
2. Substitute `e` → `i` (`sittin`)
3. Insert `g` at the end (`sitting`)

The table below shows $dp[i][j]$ for these strings, with row $i$ labelled by $i$ and $a_i$ and column $j$ by $j$ and $b_j$. The answer is $dp[6][7] = 3$. The entries in bold are the ones visited when the edit script is recovered; they correspond to the alignment shown earlier.

|         | 0     | 1 s   | 2 i   | 3 t   | 4 t   | 5 i   | 6 n   | 7 g   |
|---------|-------|-------|-------|-------|-------|-------|-------|-------|
| **0**   | **0** | 1     | 2     | 3     | 4     | 5     | 6     | 7     |
| **1 k** | 1     | **1** | 2     | 3     | 4     | 5     | 6     | 7     |
| **2 i** | 2     | 2     | **1** | 2     | 3     | 4     | 5     | 6     |
| **3 t** | 3     | 3     | 2     | **1** | 2     | 3     | 4     | 5     |
| **4 t** | 4     | 4     | 3     | 2     | **1** | 2     | 3     | 4     |
| **5 e** | 5     | 5     | 4     | 3     | 2     | **2** | 3     | 4     |
| **6 n** | 6     | 6     | 5     | 4     | 3     | 3     | **2** | **3** |

### Recovering the edit script

By backtracking through the DP table from $dp[m][n]$ to $dp[0][0]$, we can recover the actual sequence of edit operations. At each cell $(i, j)$, the backtracking code (elided from the listing above) checks four cases in this order:

1. If $i, j \geq 1$ and $a_i = b_j$: a **match**; move to $(i-1, j-1)$.
2. Otherwise, if $i, j \geq 1$ and $dp[i][j] = dp[i-1][j-1] + 1$: **substitute** $b_j$ for $a_i$; move to $(i-1, j-1)$.
3. Otherwise, if $j \geq 1$ and $dp[i][j] = dp[i][j-1] + 1$: **insert** $b_j$; move to $(i, j-1)$.
4. Otherwise: **delete** $a_i$; move to $(i-1, j)$.

Each step follows a term of the recurrence that attains $dp[i][j]$. For case 1 this holds because the match term is the minimum, as shown above; for case 4, because when the other terms do not attain the minimum, the deletion term must. On row 0 case 3 always applies, and on column 0 case 4. A match keeps the value of the entry and every other step lowers it by 1, so the script contains exactly $dp[m][n]$ operations other than matches. For `kitten` and `sitting` the loop starts at $(6, 7)$, inserts `g`, matches `n`, substitutes `i` for `e`, matches `t`, `t`, and `i`, and substitutes `s` for `k`: read from the start, this is the script of the example. Our implementation collects the steps from the end, reverses them, and returns an array of `EditStep` objects, each recording the operation type, the characters involved, and their positions in $a$ and $b$.

## 0/1 Knapsack

The **0/1 knapsack problem** models a fundamental resource allocation trade-off: given $n$ items, each with a weight $w_i$ and a value $v_i$, and a knapsack of capacity $W$, select a subset of items that maximizes total value without exceeding the capacity. The weights and the capacity are non-negative integers, because the algorithm uses them as table indices.

The "0/1" qualifier means each item is either taken or left — no fractions. This distinguishes it from the **fractional knapsack** problem (Chapter 17), which has a greedy solution.

### The DP formulation

**Sub-problems.** For $0 \leq i \leq n$ and $0 \leq w \leq W$, let $dp[i][w]$ be the maximum total value of a subset of items $1, \ldots, i$ whose total weight is at most $w$. Note the two different uses of the letter: $w$ is a capacity between 0 and $W$, while $w_i$ is the weight of item $i$. The answer is $dp[n][W]$.

**Recurrence.**

$$dp[i][w] = \begin{cases} dp[i-1][w] & \text{if } w_i > w \\ \max\bigl(dp[i-1][w],\; dp[i-1][w - w_i] + v_i\bigr) & \text{otherwise} \end{cases}$$

For each item, we choose the better of two options: skip it (value stays at $dp[i-1][w]$) or take it (add its value to the best we can do with the remaining capacity).

**Base cases.** $dp[0][w] = 0$ for all $w$ (no items, no value).

**Computation order.** Row by row, for $i = 1, \ldots, n$: row $i$ depends only on row $i - 1$.

**Why the recurrence is correct.** Let $S$ be a subset of items $1, \ldots, i$ with total weight at most $w$ and the maximum total value $dp[i][w]$. If $S$ does not contain item $i$, then $S$ is a subset of items $1, \ldots, i-1$ of weight at most $w$, so $dp[i][w] \leq dp[i-1][w]$. If $S$ contains item $i$ (which requires $w_i \leq w$), then $S \setminus \{i\}$ is a subset of items $1, \ldots, i-1$ of weight at most $w - w_i$, and it must have the maximum value $dp[i-1][w - w_i]$ among such subsets: otherwise we could replace it by a more valuable one, add item $i$ back, and beat $S$ (cut and paste). So $dp[i][w] = dp[i-1][w - w_i] + v_i$ in this case. Conversely, both options in the recurrence describe actual subsets of items $1, \ldots, i$ that fit into capacity $w$, so neither exceeds $dp[i][w]$.

```typescript
export function knapsack(
  items: KnapsackItem[],
  capacity: number,
): KnapsackResult {
  if (capacity < 0) throw new RangeError('capacity must be non-negative');

  const n = items.length;

  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(capacity + 1).fill(0),
  );

  for (let i = 1; i <= n; i++) {
    const item = items[i - 1]!;
    for (let w = 0; w <= capacity; w++) {
      dp[i]![w] = dp[i - 1]![w]!;
      if (item.weight <= w) {
        const withItem = dp[i - 1]![w - item.weight]! + item.value;
        if (withItem > dp[i]![w]!) {
          dp[i]![w] = withItem;
        }
      }
    }
  }

  // Backtrack to find which items were selected.
  const selectedItems: number[] = [];
  let w = capacity;
  for (let i = n; i > 0; i--) {
    if (dp[i]![w] !== dp[i - 1]![w]) {
      selectedItems.push(i - 1);
      w -= items[i - 1]!.weight;
    }
  }
  selectedItems.reverse();

  const totalWeight = selectedItems.reduce(
    (sum, idx) => sum + items[idx]!.weight,
    0,
  );

  return {
    maxValue: dp[n]![capacity]!,
    selectedItems,
    totalWeight,
  };
}
```

The code numbers items from 0, so item $i$ of the recurrence is `items[i - 1]`, and `selectedItems` holds 0-based indices. When taking the item does not give a strictly larger value, the code keeps `dp[i - 1][w]`, so ties go to skipping. The backtracking loop walks back from $(n, W)$. If $dp[i][w] = dp[i-1][w]$, skipping item $i$ is optimal and the loop moves on to $i - 1$ with the same $w$. Otherwise the maximum must have come from taking item $i$, so $w_i \leq w$ and $dp[i][w] = dp[i-1][w - w_i] + v_i$; the loop records the item and reduces $w$ by $w_i$. In both cases the value of the recorded items plus $dp[i][w]$ stays equal to $dp[n][W]$, and their weight plus $w$ stays equal to $W$. At the end $i = 0$ and $dp[0][w] = 0$, so the recorded items have the optimal value $dp[n][W]$ and weight $W - w \leq W$.

**Complexity.** The table has $(n + 1)(W + 1)$ entries, each filled in constant time, and the backtracking takes $n$ steps, so the time is $\Theta(nW)$ (for $n, W \geq 1$). The table takes $\Theta(nW)$ space.

**Important caveat.** Like the coin change algorithms, this is a **pseudo-polynomial** algorithm. The running time depends on the **numeric value** of $W$, not on the number of bits needed to represent it, which is only about $\log_2 W$. If $W$ is exponentially large in the input size, the algorithm becomes exponential. This distinction is crucial when discussing NP-completeness (Chapter 21): the 0/1 knapsack problem is NP-hard (its decision version, which asks whether some subset of weight at most $W$ has value at least a given bound, is NP-complete), and the pseudo-polynomial algorithm does not contradict this, because it is not a polynomial-time algorithm.

**Example.** Items: $(w=10, v=60)$, $(w=20, v=100)$, $(w=30, v=120)$. Capacity: 50. The optimal selection is items 2 and 3 (weight 50, value 220); the code returns `selectedItems: [1, 2]` and `totalWeight: 50`. Taking the items in order of value per unit of weight (6, 5, and 4) would not find it: that rule takes items 1 and 2 and then has no room for item 3, ending with value 160.

The code fills all 51 columns $w = 0, 1, \ldots, 50$. Here every weight is a multiple of 10, so a subset fits into capacity $w$ exactly when it fits into $10 \lfloor w/10 \rfloor$, and each row is constant between consecutive multiples of 10. The table therefore shows only those columns:

| $i$ (item $w_i$, $v_i$) | $w = 0$ | 10 | 20 | 30 | 40 | 50 |
|-------------------------|---------|----|----|----|----|----|
| 0 (no items)            | 0       | 0  | 0  | 0  | 0  | 0  |
| 1 (10, 60)              | 0       | 60 | 60 | 60 | 60 | 60 |
| 2 (20, 100)             | 0       | 60 | 100 | 160 | 160 | 160 |
| 3 (30, 120)             | 0       | 60 | 100 | 160 | 180 | **220** |

For example, $dp[3][50] = \max(dp[2][50],\; dp[2][20] + 120) = \max(160, 220) = 220$. Backtracking from $(3, 50)$: $dp[3][50] = 220 \neq 160 = dp[2][50]$, so item 3 is taken and $w$ becomes 20; $dp[2][20] = 100 \neq 60 = dp[1][20]$, so item 2 is taken and $w$ becomes 0; $dp[1][0] = 0 = dp[0][0]$, so item 1 is skipped.

### Space optimization

Since row $i$ depends only on row $i-1$, we can reduce space to $O(W)$ by using a single 1D array and iterating weights in **decreasing** order (to avoid using an item twice):

```typescript
const dp = new Array<number>(capacity + 1).fill(0);
for (const item of items) {
  for (let w = capacity; w >= item.weight; w--) {
    dp[w] = Math.max(dp[w]!, dp[w - item.weight]! + item.value);
  }
}
// dp[capacity] is the maximum value.
```

Before the pass for item $i$, `dp[w]` holds $dp[i-1][w]$. Because the pass visits capacities in decreasing order, when it updates `dp[w]` the entry `dp[w - item.weight]` has not been updated yet and still holds $dp[i-1][w - w_i]$, as the recurrence requires; entries with $w < w_i$ keep $dp[i-1][w]$, which is the first case of the recurrence. In increasing order, `dp[w - item.weight]` would already hold $dp[i][w - w_i]$, which may include item $i$, so the item could be taken again. That is exactly how the coin-counting loop above lets a denomination be used any number of times; here it would solve a different problem, in which each item may be taken repeatedly. On our example it returns 300 (five copies of item 1) instead of 220.

However, this optimization prevents us from backtracking to recover which items were selected, since the full table is no longer available.

## Matrix chain multiplication

Given a chain of $n$ matrices $A_1, A_2, \ldots, A_n$ where matrix $A_i$ has dimensions $p_{i-1} \times p_i$, we want to parenthesize the product $A_1 A_2 \cdots A_n$ to **minimize the total number of scalar multiplications**.

Multiplying a $p \times q$ matrix by a $q \times r$ matrix with the standard algorithm takes $pqr$ scalar multiplications: the result is a $p \times r$ matrix, and each of its $pr$ entries is a sum of $q$ products. Matrix multiplication is associative, so any parenthesization yields the same result. But the cost varies dramatically. For three matrices with dimensions $10 \times 20$, $20 \times 30$, $30 \times 40$:

- $(A_1 A_2) A_3$: cost $= 10 \cdot 20 \cdot 30 + 10 \cdot 30 \cdot 40 = 6000 + 12000 = 18000$
- $A_1 (A_2 A_3)$: cost $= 20 \cdot 30 \cdot 40 + 10 \cdot 20 \cdot 40 = 24000 + 8000 = 32000$

The first parenthesization is nearly twice as fast.

Trying every parenthesization is hopeless for long chains. Let $P(n)$ be the number of ways to parenthesize a chain of $n$ matrices. The outermost multiplication splits the chain into $A_1 \cdots A_k$ and $A_{k+1} \cdots A_n$ for some $k$ with $1 \leq k < n$, and the two parts are parenthesized independently, so $P(1) = 1$ and

$$P(n) = \sum_{k=1}^{n-1} P(k)\, P(n-k) \quad \text{for } n \geq 2.$$

For $n \geq 3$, the terms for $k = 1$ and $k = n - 1$ are two different terms, each equal to $P(n-1)$, so $P(n) \geq 2P(n-1)$. Since $P(2) = 1$, induction gives $P(n) \geq 2^{n-2}$ for $n \geq 2$. (The values $1, 1, 2, 5, 14, 42, \ldots$ are known as the Catalan numbers, and they grow faster still.)

### The DP formulation

**Sub-problems.** For $1 \leq i \leq j \leq n$, let $m[i][j]$ be the minimum number of scalar multiplications needed to compute the product $A_i A_{i+1} \cdots A_j$. The answer is $m[1][n]$.

**Recurrence.** For $1 \leq i < j \leq n$,

$$m[i][j] = \min_{i \leq k < j} \left( m[i][k] + m[k+1][j] + p_{i-1} \cdot p_k \cdot p_j \right)$$

The idea: split the chain at position $k$, compute the two sub-chains optimally, and add the cost of multiplying the resulting two matrices.

**Base cases.** $m[i][i] = 0$ (a single matrix requires no multiplication).

**Computation order.** Solve by increasing chain length $\ell = j - i + 1$. The two sub-chains in the recurrence have lengths $k - i + 1$ and $j - k$, both smaller than $\ell$, so their entries are already known.

**Why the recurrence is correct.** Consider an optimal parenthesization of $A_i \cdots A_j$ with $i < j$. Its last multiplication multiplies the product $A_i \cdots A_k$, a $p_{i-1} \times p_k$ matrix, by the product $A_{k+1} \cdots A_j$, a $p_k \times p_j$ matrix, for some $k$ with $i \leq k < j$, at a cost of $p_{i-1} p_k p_j$. The total cost is this plus the costs of computing the two products, and these two costs do not affect each other. So the parenthesization of $A_i \cdots A_k$ that it contains must be optimal: if a cheaper one existed, we could paste it in and lower the total (cut and paste). The same holds for $A_{k+1} \cdots A_j$. Hence the optimal cost is the term of the recurrence for this $k$. Every other term is the cost of some parenthesization, so it is not smaller, and the minimum over all $k$ is the optimal cost.

In the code, `dims` holds $p_0, p_1, \ldots, p_n$, the variable `l` is $\ell$, and the table `s` records the split $k$ that attains each minimum.

```typescript
export function matrixChainOrder(dims: number[]): MatrixChainResult {
  if (dims.length < 2) {
    throw new Error('dims must have at least 2 elements (at least one matrix)');
  }

  const n = dims.length - 1;

  const m: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(n + 1).fill(0),
  );
  const s: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(n + 1).fill(0),
  );

  for (let l = 2; l <= n; l++) {
    for (let i = 1; i <= n - l + 1; i++) {
      const j = i + l - 1;
      m[i]![j] = Infinity;

      for (let k = i; k < j; k++) {
        const cost =
          m[i]![k]! + m[k + 1]![j]! + dims[i - 1]! * dims[k]! * dims[j]!;
        if (cost < m[i]![j]!) {
          m[i]![j] = cost;
          s[i]![j] = k;
        }
      }
    }
  }

  // ... buildParens(i, j), shown below ...

  return {
    minCost: m[1]![n]!,
    parenthesization: buildParens(1, n),
    splits: s,
  };
}
```

The split table $s$ records where the optimal split occurs for each sub-chain. We use it to reconstruct the optimal parenthesization recursively, with a helper function nested inside `matrixChainOrder` so that it can read `s`:

```typescript
function buildParens(i: number, j: number): string {
  if (i === j) return `A${i}`;
  return `(${buildParens(i, s[i]![j]!)}${buildParens(s[i]![j]! + 1, j)})`;
}
```

With $k = s[i][j]$, an optimal parenthesization of $A_i \cdots A_j$ multiplies an optimal parenthesization of $A_i \cdots A_k$ by one of $A_{k+1} \cdots A_j$, which is exactly what the function builds.

**Complexity.** For each chain length $\ell$ there are $n - \ell + 1$ chains, and each has $\ell - 1$ possible splits, so the innermost loop body runs

$$\sum_{\ell=2}^{n} (n - \ell + 1)(\ell - 1) = \sum_{t=1}^{n-1} t\,(n - t) = n \cdot \frac{(n-1)n}{2} - \frac{(n-1)n(2n-1)}{6} = \frac{(n-1)n(n+1)}{6} = \frac{n^3 - n}{6}$$

times, where we substituted $t = \ell - 1$. Each run takes constant time, so filling the tables takes $\Theta(n^3)$ time. `buildParens` makes $2n - 1$ calls, one for each matrix and one for each of the $n - 1$ multiplications; even counting the string concatenations, it takes only $O(n^2)$ time. The two tables take $\Theta(n^2)$ space.

**Example.** The classic CLRS example with dimensions $[30, 35, 15, 5, 10, 20, 25]$, that is, six matrices of sizes $30 \times 35$, $35 \times 15$, $15 \times 5$, $5 \times 10$, $10 \times 20$, and $20 \times 25$, yields an optimal cost of 15,125 scalar multiplications. The table below shows $m[i][j]$ for $i \leq j$ and, in parentheses, the split $s[i][j]$:

|             | $j = 1$ | 2           | 3           | 4           | 5           | 6             |
|-------------|---------|-------------|-------------|-------------|-------------|---------------|
| **$i = 1$** | 0       | 15750 (1)   | 7875 (1)    | 9375 (3)    | 11875 (3)   | **15125 (3)** |
| **2**       |         | 0           | 2625 (2)    | 4375 (3)    | 7125 (3)    | 10500 (3)     |
| **3**       |         |             | 0           | 750 (3)     | 2500 (3)    | 5375 (3)      |
| **4**       |         |             |             | 0           | 1000 (4)    | 3500 (5)      |
| **5**       |         |             |             |             | 0           | 5000 (5)      |
| **6**       |         |             |             |             |             | 0             |

The main diagonal ($\ell = 1$) holds the base cases, and the code fills the other diagonals one after another, up to the corner $m[1][6]$ ($\ell = 6$). For example,

$$m[2][5] = \min \begin{cases} m[2][2] + m[3][5] + p_1 p_2 p_5 = 0 + 2500 + 35 \cdot 15 \cdot 20 = 13000 & (k = 2) \\ m[2][3] + m[4][5] + p_1 p_3 p_5 = 2625 + 1000 + 35 \cdot 5 \cdot 20 = 7125 & (k = 3) \\ m[2][4] + m[5][5] + p_1 p_4 p_5 = 4375 + 0 + 35 \cdot 10 \cdot 20 = 11375 & (k = 4) \end{cases}$$

so $m[2][5] = 7125$ with $s[2][5] = 3$. Reading the splits from the corner, $s[1][6] = 3$ splits the chain into $A_1 A_2 A_3$ and $A_4 A_5 A_6$; then $s[1][3] = 1$ and $s[4][6] = 5$. `buildParens(1, 6)` returns `((A1(A2A3))((A4A5)A6))`.

## Longest increasing subsequence

Given a sequence of numbers $a_1, a_2, \ldots, a_n$, a **longest increasing subsequence** (LIS) is a longest subsequence $a_{i_1}, a_{i_2}, \ldots, a_{i_k}$ such that $i_1 < i_2 < \cdots < i_k$ and $a_{i_1} < a_{i_2} < \cdots < a_{i_k}$. Increasing means strictly increasing here, so equal elements cannot both be used. There may be several longest increasing subsequences.

**Applications.** LIS is closely tied to patience sorting, which gives the faster algorithm below its name. It is used by the *patience diff* algorithm, which version control tools such as Git offer for comparing files, and in computational geometry (longest chain of points dominated by each other).

### O(n²) dynamic programming

**Sub-problems.** For $1 \leq i \leq n$, let $dp[i]$ be the length of a longest increasing subsequence that ends with the element $a_i$ (that is, whose last index is $i$). Every increasing subsequence ends somewhere, so the answer is $\max_{1 \leq i \leq n} dp[i]$, not $dp[n]$.

**Recurrence.**

$$dp[i] = 1 + \max_{j < i,\; a_j < a_i} dp[j]$$

(If no such $j$ exists, $dp[i] = 1$.)

**Base cases.** $dp[1] = 1$. More generally, $dp[i] = 1$ whenever no earlier element is smaller than $a_i$: the element alone is an increasing subsequence of length 1. The code therefore initializes every entry to 1.

**Computation order.** Increasing $i$: $dp[i]$ depends only on entries $dp[j]$ with $j < i$.

**Why the recurrence is correct.** Take a longest increasing subsequence that ends with $a_i$. If its length is 1, no earlier element is smaller than $a_i$ (such an element followed by $a_i$ would be longer), which is the case $dp[i] = 1$. If its length is at least 2, let $a_j$ be its second-to-last element; then $j < i$ and $a_j < a_i$, and the part before $a_i$ is an increasing subsequence ending with $a_j$. That part must be a longest one, of length $dp[j]$: otherwise a longer one followed by $a_i$ would beat ours (cut and paste). So $dp[i] = dp[j] + 1$ for this $j$. Conversely, each term $dp[j] + 1$ is the length of an actual increasing subsequence ending with $a_i$ (a longest one ending with $a_j$, followed by $a_i$), so no term exceeds $dp[i]$.

```typescript
export function lisDP(arr: readonly number[]): LISResult {
  const n = arr.length;
  if (n === 0) return { length: 0, subsequence: [] };

  const dp = new Array<number>(n).fill(1);
  const parent = new Array<number>(n).fill(-1);

  for (let i = 1; i < n; i++) {
    for (let j = 0; j < i; j++) {
      if (arr[j]! < arr[i]! && dp[j]! + 1 > dp[i]!) {
        dp[i] = dp[j]! + 1;
        parent[i] = j;
      }
    }
  }

  // Find the index where the LIS ends.
  let bestLen = 0;
  let bestIdx = 0;
  for (let i = 0; i < n; i++) {
    if (dp[i]! > bestLen) {
      bestLen = dp[i]!;
      bestIdx = i;
    }
  }

  // Backtrack to recover the subsequence.
  const subsequence: number[] = [];
  let idx = bestIdx;
  while (idx !== -1) {
    subsequence.push(arr[idx]!);
    idx = parent[idx]!;
  }
  subsequence.reverse();

  return { length: bestLen, subsequence };
}
```

The code uses 0-based positions, so its `dp[i]` is $dp[i + 1]$ above. The array `parent` records, for each position, the predecessor $j$ that attained the maximum (the first one, because the comparison is strict), or $-1$ if there is none. After the table is filled, the code finds the first position with the largest $dp$ value and follows `parent` back from it.

**Example.** For the sequence $[0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15]$ the code computes (with 0-based positions):

| $i$              | 0  | 1 | 2 | 3  | 4 | 5  | 6 | 7  | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|------------------|----|---|---|----|---|----|---|----|---|---|----|----|----|----|----|----|
| `arr[i]`         | 0  | 8 | 4 | 12 | 2 | 10 | 6 | 14 | 1 | 9 | 5  | 13 | 3  | 11 | 7  | 15 |
| `dp[i]`          | 1  | 2 | 2 | 3  | 2 | 3  | 3 | 4  | 2 | 4 | 3  | 5  | 3  | 5  | 4  | 6  |
| `parent[i]`      | -1 | 0 | 0 | 1  | 0 | 1  | 2 | 3  | 0 | 6 | 2  | 9  | 4  | 9  | 6  | 11 |

For example, the elements before position 9 that are smaller than 9 sit at positions 0, 1, 2, 4, 6, and 8, with $dp$ values 1, 2, 2, 2, 3, and 2. The largest is 3, at position 6, so `dp[9]` $= 4$ and `parent[9]` $= 6$. The largest value overall is `dp[15]` $= 6$; following `parent` from position 15 visits positions 15, 11, 9, 6, 2, 0, so `lisDP` returns $[0, 4, 6, 9, 13, 15]$.

**Complexity.** For each $i$ the inner loop examines all $i$ earlier positions, so the double loop performs $\sum_{i=1}^{n-1} i = n(n-1)/2$ iterations of constant work, and the rest takes $O(n)$. The time is $\Theta(n^2)$ and the space $\Theta(n)$.

### O(n log n) patience sorting

We can improve to $O(n \log n)$ using a technique inspired by the card game Patience. Maintain an array `tails` where `tails[i]` is the smallest tail element of all increasing subsequences of length $i + 1$ found so far.

For each element in the input:

- **Binary search** for the leftmost position in `tails` where `tails[pos] >= val`.
- Replace `tails[pos]` with `val` (or extend `tails` if `val` is larger than all current tails).

The key invariant is that `tails` is always sorted, which is what makes binary search possible. The name comes from patience sorting, a way of sorting a deck of cards into piles: if we think of `tails[pos]` as the top card of pile `pos`, each card is placed on the leftmost pile whose top card is not smaller than it, or starts a new pile on the right.

```typescript
export function lisBinarySearch(arr: readonly number[]): LISResult {
  const n = arr.length;
  if (n === 0) return { length: 0, subsequence: [] };

  const tails: number[] = [];
  const tailIndices: number[] = [];
  const parent = new Array<number>(n).fill(-1);

  for (let i = 0; i < n; i++) {
    const val = arr[i]!;

    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (tails[mid]! < val) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }

    tails[lo] = val;
    tailIndices[lo] = i;

    if (lo > 0) {
      parent[i] = tailIndices[lo - 1]!;
    }
  }

  // Backtrack to recover the subsequence.
  const length = tails.length;
  const subsequence: number[] = [];
  let idx = tailIndices[length - 1]!;
  for (let k = 0; k < length; k++) {
    subsequence.push(arr[idx]!);
    idx = parent[idx]!;
  }
  subsequence.reverse();

  return { length, subsequence };
}
```

Provided `tails` is sorted (we prove this below), the binary search loop keeps every entry before position `lo` smaller than `val` and every entry from position `hi` on at least `val`. When `lo` and `hi` meet, `lo` is the position `pos` described above, which equals the number of entries smaller than `val`. The assignment `tails[lo] = val` either replaces an entry or, when `lo` equals `tails.length`, appends one.

**Why it works.** We claim that after any prefix of the input has been processed, the following invariant holds: for each length $\ell$ from 1 to `tails.length`, $\textit{tails}[\ell - 1]$ is the smallest value that ends an increasing subsequence of length $\ell$ of the prefix, and the prefix has no increasing subsequence longer than `tails.length`. Before any element is processed, `tails` is empty and the invariant holds trivially.

The invariant implies that `tails` is strictly increasing. An increasing subsequence of length $\ell + 1$ that ends with $\textit{tails}[\ell]$ begins with an increasing subsequence of length $\ell$ whose last element is smaller than $\textit{tails}[\ell]$, so $\textit{tails}[\ell - 1] < \textit{tails}[\ell]$.

Now let `val` be the next element. Because `tails` is sorted, the binary search finds the number `pos` of entries smaller than `val`. The new element can extend an increasing subsequence of length $\ell$ exactly when some such subsequence ends with a value below `val`, that is, when $\textit{tails}[\ell - 1] < \textit{val}$, which holds for $\ell \leq \textit{pos}$ and for no larger $\ell$. So the longest increasing subsequences ending with `val` have length $\textit{pos} + 1$. They do not change the entries for lengths up to $\textit{pos}$, whose current values are smaller than `val`, and no new subsequence is longer than $\textit{pos} + 1$. For length $\textit{pos} + 1$, `val` is a new candidate, and the smallest one: either `pos` equals `tails.length` and no subsequence of that length existed before (so `tails` grows by one), or $\textit{tails}[\textit{pos}] \geq \textit{val}$. Setting `tails[pos] = val` therefore restores the invariant. After the whole input has been processed, the invariant says that `tails.length` is the length of an LIS.

**Recovering the subsequence.** The array `tailIndices` stores, for each entry of `tails`, the position in `arr` of that element. When the element at position $i$ is placed at `tails[pos]` with `pos` $\geq 1$, the code sets `parent[i]` to `tailIndices[pos - 1]`: the position of an earlier, smaller element that currently ends an increasing subsequence of length `pos`. By induction on $i$, following `parent` from position $i$ visits the positions of an increasing subsequence of length `pos + 1` that ends at position $i$: the element at `tailIndices[pos - 1]` was placed at `tails[pos - 1]` when it was processed, so its own chain has length `pos`. The backtracking loop starts from `tailIndices[length - 1]` and follows `parent` until it has collected `length` elements.

**Example.** For the sequence $[0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15]$, the LIS has length 6. The table shows each step, with `lo` the position found by the binary search:

| $i$ | `arr[i]` | `lo` | `tails` after the step | `parent[i]` |
|-----|----------|------|------------------------|-------------|
| 0   | 0        | 0    | [0]                    | -1          |
| 1   | 8        | 1    | [0, 8]                 | 0           |
| 2   | 4        | 1    | [0, 4]                 | 0           |
| 3   | 12       | 2    | [0, 4, 12]             | 2           |
| 4   | 2        | 1    | [0, 2, 12]             | 0           |
| 5   | 10       | 2    | [0, 2, 10]             | 4           |
| 6   | 6        | 2    | [0, 2, 6]              | 4           |
| 7   | 14       | 3    | [0, 2, 6, 14]          | 6           |
| 8   | 1        | 1    | [0, 1, 6, 14]          | 0           |
| 9   | 9        | 3    | [0, 1, 6, 9]           | 6           |
| 10  | 5        | 2    | [0, 1, 5, 9]           | 8           |
| 11  | 13       | 4    | [0, 1, 5, 9, 13]       | 9           |
| 12  | 3        | 2    | [0, 1, 3, 9, 13]       | 8           |
| 13  | 11       | 4    | [0, 1, 3, 9, 11]       | 9           |
| 14  | 7        | 3    | [0, 1, 3, 7, 11]       | 12          |
| 15  | 15       | 5    | [0, 1, 3, 7, 11, 15]   | 13          |

At the end, `tailIndices[5]` $= 15$, and following `parent` from position 15 visits positions 15, 13, 9, 6, 4, 0. One such subsequence is therefore $[0, 2, 6, 9, 11, 15]$, which is what `lisBinarySearch` returns; it differs from the answer of `lisDP`, and both are correct. Note that the final `tails`, $[0, 1, 3, 7, 11, 15]$, is not itself a subsequence of the input (11 comes before 7): it records only the smallest tail for each length.

**Complexity.** Each binary search runs on at most $n$ entries and takes $O(\log n)$ iterations (Chapter 3), and everything else takes $O(1)$ per element, plus $O(n)$ for the backtracking. The time is $O(n \log n)$, and the three arrays take $\Theta(n)$ space.

## Summary

Dynamic programming transforms problems with exponential brute-force solutions into efficient algorithms by exploiting **optimal substructure** and **overlapping subproblems**. The key insight is simple: do not recompute — remember. Whether through top-down memoization or bottom-up tabulation, DP systematically stores solutions to subproblems and builds toward the final answer.

We saw this principle in action across seven problems: from the elementary Fibonacci sequence (which illustrates the core idea) to sophisticated optimization problems like matrix chain multiplication and the knapsack problem. Each problem followed the same five-step recipe: define subproblems, write the recurrence, identify base cases, determine computation order, and recover the solution. Most of the resulting algorithms run in polynomial time; the coin change and knapsack algorithms are pseudo-polynomial, because their running time grows with the numeric value of the amount or the capacity rather than with the number of bits that encode it.

| Problem | Sub-problem space | Recurrence | Time | Space |
|---------|------------------|------------|------|-------|
| Fibonacci | $F(n)$ | $F(n) = F(n-1) + F(n-2)$ | $O(n)$ | $O(1)$ |
| Min coin change | $dp[i]$: min coins for amount $i$ | $dp[i] = 1 + \min dp[i-d_j]$ | $O(Ak)$, pseudo-polynomial | $O(A)$ |
| LCS | $dp[i][j]$: LCS of prefixes | match or skip | $O(mn)$ | $O(mn)$ |
| Edit distance | $dp[i][j]$: edit dist of prefixes | match, sub, ins, del | $O(mn)$ | $O(mn)$ |
| 0/1 Knapsack | $dp[i][w]$: best value, items $1..i$, cap $w$ | take or skip item $i$ | $O(nW)$, pseudo-polynomial | $O(nW)$ |
| Matrix chain | $m[i][j]$: min cost for $A_i \cdots A_j$ | split at $k$ | $O(n^3)$ | $O(n^2)$ |
| LIS | $dp[i]$: LIS ending at $i$ | extend from $j < i$ | $O(n^2)$; $O(n \log n)$ with patience sorting | $O(n)$ |

In the next chapter, we turn to **greedy algorithms** — a complementary design paradigm that, when applicable, yields even simpler and more efficient solutions than DP. The key challenge with greedy algorithms is proving that the locally optimal choice at each step leads to a globally optimal solution — a property that holds for some problems but not others. Understanding when to use DP and when to use greedy is one of the most important skills in algorithm design.

## Exercises

**Exercise 16.1.** _Rod cutting._ Given a rod of length $n$ and a price table $p[1..n]$ where $p[i]$ is the price of a rod of length $i$, find the maximum revenue obtainable by cutting the rod into pieces. Write the recurrence, implement both top-down and bottom-up solutions, and analyze their complexity.

**Exercise 16.2.** _Subset sum._ Given a set of positive integers $S$ and a target $T$, determine whether there exists a subset of $S$ that sums to $T$. Define the subproblems, write the recurrence, and implement a tabulated solution. What is the relationship between this problem and 0/1 knapsack?

**Exercise 16.3.** _Counting LCS._ Modify the LCS algorithm to count the **number of distinct** longest common subsequences, as sequences of elements (not just find one). For example, ABCBDAB and BDCABA have three: BCBA, BCAB, and BDAB. What changes are needed in the recurrence and the table? _Hint:_ when $x_i \neq y_j$ and $dp[i-1][j] = dp[i][j-1]$, some subsequences are counted by both neighbours; which ones?

**Exercise 16.4.** _Weighted edit distance._ Generalize the edit distance algorithm so that insertions, deletions, and substitutions can have different costs (not all equal to 1). For example, in DNA alignment, a substitution between similar nucleotides might cost less than one between dissimilar nucleotides. Implement this generalization and verify it on a test case. _Hint:_ start from the form of the recurrence with three terms in the minimum, derived from alignments.

**Exercise 16.5.** _LIS and LCS connection._ Prove that the LIS problem can be reduced to LCS by computing the LCS of the original sequence and the sorted sequence of its distinct values. Why must duplicates be removed? Is this reduction efficient? When would you prefer the $O(n \log n)$ patience-sorting approach over the LCS-based approach?
