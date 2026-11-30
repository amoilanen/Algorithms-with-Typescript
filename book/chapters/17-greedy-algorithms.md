# Greedy Algorithms

_Dynamic programming (Chapter 16) achieves optimal solutions by methodically exploring all subproblems and combining their answers. Greedy algorithms take a more aggressive approach: at each step they make the locally optimal choice and never look back. When a greedy strategy works, the result is typically a simpler and faster algorithm — often just a single pass over sorted data. The catch is that the locally optimal choice does not always lead to a globally optimal solution, so correctness requires proof. In this chapter we develop two proof techniques — the "greedy stays ahead" argument and the exchange argument — and apply them to three classic problems: interval scheduling, Huffman coding, and fractional knapsack._

## The greedy strategy

A greedy algorithm builds a solution incrementally. At each step it examines the available candidates, selects the one that looks best according to some criterion, and commits to that choice irrevocably. It never reconsiders past decisions or explores alternative combinations.

We have already met greedy algorithms. Dijkstra's algorithm (Chapter 13) always finalizes the unvisited vertex with the smallest distance estimate, and Kruskal's and Prim's algorithms (Chapter 14) always add the lightest edge that does not close a cycle (Kruskal) or that leaves the tree built so far (Prim). Each needed its own argument that these local choices add up to an optimal answer; for the minimum spanning tree algorithms, that argument was the cut property.

Contrast this with dynamic programming:

| | Dynamic programming | Greedy |
|---|---|---|
| **Decisions** | Deferred: tries every choice for each subproblem and keeps the best | Immediate: commits to one choice at each step |
| **Subproblems** | Many, overlapping, all solved and stored in a table | One: after each choice, a single smaller subproblem remains |
| **Correctness** | Follows from optimal substructure, since the recurrence considers every choice | Requires a specific proof that the greedy choice is safe (exchange or stays-ahead) |
| **Efficiency** | Often $O(n^2)$ or $O(n^3)$ | Often $O(n \log n)$ or $O(n)$ |

The greedy strategy works when a problem has:

1. **Optimal substructure.** An optimal solution contains optimal solutions to subproblems.
2. **The greedy-choice property.** Some optimal solution makes the greedy choice, the one that looks best locally. So committing to it never rules out an optimal solution, and we never need to reconsider it.

Property 1 is shared with DP. Property 2 is what distinguishes greedy problems: it asserts that committing to the local optimum is safe. Together they show by induction that a greedy algorithm is optimal: by property 2 the first choice is safe, by property 1 the rest of an optimal solution that makes this choice is an optimal solution of the smaller problem that remains, and the algorithm solves that smaller problem greedily as well.

## Proving greedy algorithms correct

Because the greedy-choice property is not obvious, we need rigorous proofs. Two standard techniques are widely used.

### Greedy stays ahead

**Idea.** Show that after each step, the greedy solution is at least as good as any other solution at the same step. If the greedy algorithm stays ahead (or tied) at every step, it must be at least as good as the optimum overall.

**Structure of the proof:**

1. Define a measure of progress after $i$ steps.
2. Prove by induction that the greedy solution's measure is at least as good as the optimal solution's measure after every step $i$.
3. Conclude that the final greedy solution is optimal.

We will use this technique for interval scheduling below.

### Exchange argument

**Idea.** Start with an arbitrary optimal solution. Show that it can be transformed — step by step, by "exchanging" its choices for greedy choices — into the greedy solution without worsening the objective. If an optimal solution can always be transformed into the greedy solution, the greedy solution must be optimal.

**Structure of the proof:**

1. Consider an optimal solution $O$ that differs from the greedy solution $G$.
2. Identify the first point where $O$ and $G$ differ.
3. Show that modifying $O$ to agree with $G$ at that point does not make $O$ worse, so the modified solution is still optimal.
4. Repeat until $O = G$.

We will use this technique for fractional knapsack. A common variant uses exchanges only to make the first choice agree: it transforms an optimal solution into one that makes the first greedy choice, which proves the greedy-choice property, and then handles the rest by induction on the smaller problem that remains. We will use this variant for Huffman coding. The proof of the cut property in Chapter 14 is an exchange argument of this kind: it exchanges one edge of a minimum spanning tree for the light edge without increasing the weight.

## Interval scheduling (activity selection)

### Problem definition

Given $n$ activities, each with a start time $s_i$ and a finish time $f_i$ (where $s_i < f_i$), select the largest subset of mutually compatible activities. Activity $i$ occupies the half-open time interval $[s_i, f_i)$: it includes its start time but not its finish time. Two activities are **compatible** if their intervals do not overlap, that is, one finishes no later than the other starts: $f_i \leq s_j$ or $f_j \leq s_i$. So an activity may start at the very moment another one finishes. In the code, an activity is an `Interval` with fields `start` and `end`.

This problem arises in resource allocation: scheduling the maximum number of non-overlapping jobs on a single machine, booking meeting rooms, or allocating time slots.

### Greedy approach

The key insight is to **sort activities by finish time** and greedily select each activity whose start time does not conflict with the previously selected activity.

Why finish time? Each alternative below sorts the activities in a different order and then selects every activity that is compatible with all those already selected. Each fails on a small example:

- **Sort by start time.** A long early activity could block many shorter ones. For $[0, 10)$, $[1, 2)$, $[3, 4)$ it selects only $[0, 10)$, while $[1, 2)$ and $[3, 4)$ fit together.
- **Sort by duration.** A short activity in the middle could block two non-overlapping ones. For $[0, 5)$, $[4, 7)$, $[6, 10)$ it selects only $[4, 7)$, which overlaps both of the others.
- **Sort by fewest conflicts.** This rule is harder to break, but it fails too. Take four compatible activities $[0, 4)$, $[5, 9)$, $[10, 14)$, $[15, 19)$, one activity $[8, 11)$ that overlaps only the middle two, three copies of $[3, 6)$, and three copies of $[13, 16)$. The activity $[8, 11)$ has the fewest conflicts (2), but selecting it rules out $[5, 9)$ and $[10, 14)$, and then at most 3 activities fit instead of 4.
- **Sort by finish time.** By always choosing the activity that finishes earliest, we leave as much room as possible for future activities.

### Algorithm

1. Sort activities by finish time.
2. Select the first activity.
3. For each subsequent activity: if its start time is $\geq$ the finish time of the last selected activity, select it.

```typescript
export interface Interval {
  start: number;
  end: number;
}

export interface IntervalSchedulingResult {
  selected: Interval[];
  count: number;
}

export function intervalScheduling(
  intervals: readonly Interval[],
): IntervalSchedulingResult {
  if (intervals.length === 0) {
    return { selected: [], count: 0 };
  }

  // Sort by finish time (break ties by start time).
  const sorted = intervals.slice().sort((a, b) => {
    if (a.end !== b.end) return a.end - b.end;
    return a.start - b.start;
  });

  const selected: Interval[] = [sorted[0]!];
  let lastEnd = sorted[0]!.end;

  for (let i = 1; i < sorted.length; i++) {
    const interval = sorted[i]!;
    if (interval.start >= lastEnd) {
      selected.push(interval);
      lastEnd = interval.end;
    }
  }

  return { selected, count: selected.length };
}
```

The variable `lastEnd` holds the finish time of the last selected activity. Comparing a new activity with that one alone is enough, because every activity selected before it finished even earlier; the correctness proof below makes this precise. The code breaks ties in finish time by start time, but any tie-breaking rule gives an optimal schedule: the proof does not depend on it.

### Example

Consider these activities, listed in order of finish time:

| Activity | Start | Finish |
|----------|-------|--------|
| A | 1 | 4 |
| B | 3 | 5 |
| C | 0 | 6 |
| D | 5 | 7 |
| E | 3 | 9 |
| F | 6 | 10 |
| G | 8 | 11 |

The greedy algorithm proceeds:

1. Select **A** $[1, 4)$, the first activity in sorted order. `lastEnd` = 4.
2. **B** starts at 3 < 4 — skip.
3. **C** starts at 0 < 4 — skip.
4. **D** starts at 5 ≥ 4 — select. `lastEnd` = 7.
5. **E** starts at 3 < 7 — skip.
6. **F** starts at 6 < 7 — skip.
7. **G** starts at 8 ≥ 7 — select. `lastEnd` = 11.

Result: {A, D, G} — 3 activities. This is optimal, as the proof below shows for every input.

### Correctness proof (greedy stays ahead)

We write $s(a)$ and $f(a)$ for the start and finish time of an activity $a$. Let $G = \{g_1, g_2, \ldots, g_k\}$ be the activities selected by the greedy algorithm, in the order it selects them, and let $O = \{o_1, o_2, \ldots, o_m\}$ be an optimal solution, sorted by finish time. Since $O$ is optimal, $m$ is the largest possible number of compatible activities. We want to show $k = m$.

We first establish three facts.

1. **$G$ is a valid schedule.** The algorithm selects an activity only if it starts no earlier than `lastEnd`, the finish time of the previously selected one: $s(g_{i+1}) \geq f(g_i)$. Since every activity starts before it finishes, for $i < j$ this gives the chain $f(g_i) \leq s(g_{i+1}) < f(g_{i+1}) \leq s(g_{i+2}) < \cdots \leq s(g_j)$. So every selected activity finishes no later than every later selected one starts, and the activities in $G$ are mutually compatible.
2. **What the algorithm selects.** $g_1$ is an activity with the earliest finish time, as it comes first in sorted order. After selecting $g_i$, the algorithm selects as $g_{i+1}$ an activity that finishes earliest among all activities starting at or after $f(g_i)$, and if there are none, it selects nothing more. Indeed, every such activity $a$ has $f(a) > s(a) \geq f(g_i)$, so it comes after $g_i$ in sorted order. The scan considers the activities after $g_i$ in order of finish time, with `lastEnd` $= f(g_i)$ until it selects one, so it selects the first of them that starts at or after $f(g_i)$: one that finishes earliest among all such activities.
3. **$O$ in order.** For each $i < m$, $s(o_{i+1}) \geq f(o_i)$. Since $o_i$ and $o_{i+1}$ are compatible, one of them finishes no later than the other starts. It cannot be that $f(o_{i+1}) \leq s(o_i)$, because then $f(o_{i+1}) \leq s(o_i) < f(o_i)$, contradicting the order by finish time.

The measure of progress is the finish time of the $i$-th selected activity. The lemma below shows that by this measure the greedy schedule is never behind: after $i$ activities, it frees the machine at least as early as the optimal one.

**Lemma (greedy stays ahead).** For every $i \leq \min(k, m)$, we have $f(g_i) \leq f(o_i)$: the $i$-th greedy activity finishes no later than the $i$-th optimal activity.

_Proof by induction on $i$:_

- **Base case** ($i = 1$). By fact 2, $g_1$ has the earliest finish time of all activities, so $f(g_1) \leq f(o_1)$.
- **Inductive step.** Assume $f(g_i) \leq f(o_i)$ for some $i < \min(k, m)$. By fact 3, $s(o_{i+1}) \geq f(o_i) \geq f(g_i)$, so $o_{i+1}$ is one of the activities starting at or after $f(g_i)$. By fact 2, $g_{i+1}$ finishes earliest among those activities, so $f(g_{i+1}) \leq f(o_{i+1})$. $\square$

**Theorem.** The greedy algorithm selects a maximum set of mutually compatible activities: $k = m$.

_Proof._ By fact 1, $G$ is a valid schedule, so $k \leq m$. Suppose $k < m$. Then $m \geq 1$, so there is at least one activity, and $k \geq 1$, because the algorithm always selects the first activity in sorted order. By the lemma with $i = k$ and by fact 3, $s(o_{k+1}) \geq f(o_k) \geq f(g_k)$, so at least one activity, $o_{k+1}$, starts at or after $f(g_k)$. By fact 2 the algorithm would then have selected a $(k+1)$-st activity, contradicting the fact that it selected only $k$. Therefore $k = m$, and the greedy solution is optimal. $\square$

### Complexity

- **Time:** $O(n \log n)$ in the worst case for sorting (the built-in `sort` is an $O(n \log n)$ comparison sort, as noted in Chapter 14), plus $O(n)$ for the single scan. Total: $O(n \log n)$.
- **Space:** $O(n)$ for the sorted copy and result.

## Huffman coding

### Problem definition

A **binary code** for an alphabet $C$ assigns each character a **codeword**, a string of bits, and a text is encoded by concatenating the codewords of its characters. A code is **prefix-free** if no codeword is a prefix of another. This guarantees that encoded text can be decoded unambiguously without delimiters: reading the bits from left to right, as soon as the bits read so far form a codeword, that codeword must be the next character, because no other codeword starts with these bits. For example, with the codewords $a = 0$, $b = 10$, $c = 11$, the bits $100110$ can only be read as $10 \mid 0 \mid 11 \mid 0$, that is, "baca".

A prefix-free code can be drawn as a binary tree, its **coding tree** $T$. The characters are the leaves, and the codeword of a character spells out the path from the root to its leaf, with 0 for "go to the left child" and 1 for "go to the right child". For the code above, $a$ is the left child of the root, and $b$ and $c$ are the children of the root's right child. Any binary tree with the characters at its leaves gives a prefix-free code in this way, because the path from the root to a leaf never passes through another leaf. Conversely, laying out the codewords of any prefix-free code as paths from a common root gives such a tree: since no codeword is a prefix of another, no codeword ends at a node that another codeword passes through, so every character ends up at a leaf. The length of the codeword of $c$ is the depth $d_T(c)$ of its leaf.

Given an alphabet $C$ of $n \geq 2$ characters, each with a known frequency $f(c) > 0$ (for example, the number of times $c$ occurs in a text), find a **prefix-free binary code** that minimizes the total encoding length:

$$B(T) = \sum_{c \in C} f(c) \cdot d_T(c)$$

where $d_T(c)$ is the depth of character $c$ in the coding tree $T$ (which equals the length of its binary codeword). If $f(c)$ counts the occurrences of $c$ in a text, $B(T)$ is the number of bits of the encoded text. (With a single character, the tree would be a lone leaf of depth 0, and every text would be encoded as the empty string, so the decoder could not tell how long the text was. We return to this case in the implementation.)

### Why variable-length codes?

Fixed-length codes (like ASCII) use $\lceil \log_2 n \rceil$ bits per character regardless of frequency. If some characters appear much more often than others, variable-length codes can do better: assign shorter codewords to frequent characters and longer ones to rare characters. Huffman codes, the subject of this section, are one stage of the DEFLATE compression format used by ZIP and gzip, and of JPEG image compression.

### Huffman's greedy algorithm

David Huffman (1952) discovered that an optimal prefix-free code can be built by a simple greedy procedure:

1. Create a leaf node for each character, with its frequency as the key.
2. Insert all leaves into a min-priority queue.
3. While the queue has more than one node:
   1. Extract the two nodes $x$ and $y$ with the lowest frequencies.
   2. Create a new internal node $z$ with $z.freq = x.freq + y.freq$, left child $x$, and right child $y$.
   3. Insert $z$ back into the queue.
4. The remaining node is the root of the Huffman tree.
5. Assign code `0` to left edges and `1` to right edges. Each character's codeword is the sequence of bits on the path from root to its leaf.

Why merge the two lowest frequencies? The frequency of an internal node is the sum of the frequencies of the leaves below it, and a leaf at depth $d$ lies below exactly $d$ internal nodes, its ancestors. So $B(T)$, which counts each $f(c)$ exactly $d_T(c)$ times, equals the sum of the frequencies of all internal nodes. Each of the $n - 1$ merges creates one internal node, so each merge adds the frequency of the node it creates to the final cost, and the greedy choice is the merge that adds the least. That this short-sighted choice is optimal overall is what we prove below.

When several nodes have the same frequency, the priority queue may extract any of them first. Different choices can give different trees, and even different codeword lengths, but by the theorem below they all have the same, minimum, cost $B(T)$.

The implementation uses the `BinaryHeap` of Chapter 11 as the min-priority queue, ordered by frequency.

```typescript
import { BinaryHeap } from '../11-heaps-and-priority-queues/binary-heap';

export type HuffmanNode = HuffmanLeaf | HuffmanInternal;

export interface HuffmanLeaf {
  kind: 'leaf';
  char: string;
  freq: number;
}

export interface HuffmanInternal {
  kind: 'internal';
  freq: number;
  left: HuffmanNode;
  right: HuffmanNode;
}

export function buildHuffmanTree(
  frequencies: ReadonlyMap<string, number>,
): HuffmanNode {
  if (frequencies.size === 0) {
    throw new RangeError('frequency map must not be empty');
  }

  // ... (throws a RangeError if any frequency is not positive)

  // Special case: single character — return a leaf.
  if (frequencies.size === 1) {
    const [char, freq] = [...frequencies][0]!;
    return { kind: 'leaf', char, freq };
  }

  const heap = new BinaryHeap<HuffmanNode>((a, b) => a.freq - b.freq);
  for (const [char, freq] of frequencies) {
    heap.insert({ kind: 'leaf', char, freq });
  }

  while (heap.size > 1) {
    const left = heap.extract()!;
    const right = heap.extract()!;
    const merged: HuffmanInternal = {
      kind: 'internal',
      freq: left.freq + right.freq,
      left,
      right,
    };
    heap.insert(merged);
  }

  return heap.extract()!;
}
```

In each iteration, the first node extracted becomes the left child and the second the right child, as in step 3 above. The code table is then extracted by a simple tree traversal:

```typescript
export type HuffmanCodeTable = Map<string, string>;

export function buildCodeTable(root: HuffmanNode): HuffmanCodeTable {
  const table: HuffmanCodeTable = new Map();

  // Special case: single character gets code '0'.
  if (root.kind === 'leaf') {
    table.set(root.char, '0');
    return table;
  }

  function walk(node: HuffmanNode, prefix: string): void {
    if (node.kind === 'leaf') {
      table.set(node.char, prefix);
      return;
    }
    walk(node.left, prefix + '0');
    walk(node.right, prefix + '1');
  }

  walk(root, '');
  return table;
}
```

A tree with a single leaf would give its character the empty codeword, so `buildCodeTable` gives it the codeword `0` instead. Each occurrence of that character then costs one bit, and the decoder below reads each `0` as one occurrence.

### Example

Consider an alphabet with these frequencies:

| Character | f | a | b | c | d | e |
|-----------|---|---|---|---|---|---|
| Frequency | 5 | 9 | 12 | 13 | 16 | 45 |

**Step-by-step tree construction.** An internal node is written as its frequency in parentheses. The last column lists the nodes in the queue in increasing order of frequency, which is the order in which they will be extracted; the heap itself stores them in a different arrangement.

| Step | Extracted (left, right) | New node | Queue after the step |
|------|-------------------------|----------|----------------------|
| start | | | f:5, a:9, b:12, c:13, d:16, e:45 |
| 1 | f:5, a:9 | (14) | b:12, c:13, (14), d:16, e:45 |
| 2 | b:12, c:13 | (25) | (14), d:16, (25), e:45 |
| 3 | (14), d:16 | (30) | (25), (30), e:45 |
| 4 | (25), (30) | (55) | e:45, (55) |
| 5 | e:45, (55) | (100) | (100) |

No two nodes in the queue ever have the same frequency, so the result does not depend on how the heap breaks ties. Here is the tree, with each edge labelled by its bit:

```
      (100)
    0/     \1
  e:45     (55)
         0/    \1
      (25)      (30)
     0/  \1    0/  \1
   b:12  c:13 (14)  d:16
             0/  \1
            f:5   a:9
```

**Resulting codes:**

| Character | Code | Length |
|-----------|------|--------|
| e | 0 | 1 |
| b | 100 | 3 |
| c | 101 | 3 |
| f | 1100 | 4 |
| a | 1101 | 4 |
| d | 111 | 3 |

**Total encoding length:** $45 \times 1 + 12 \times 3 + 13 \times 3 + 5 \times 4 + 9 \times 4 + 16 \times 3 = 45 + 36 + 39 + 20 + 36 + 48 = 224$ bits. As explained above, this is also the sum of the frequencies of the internal nodes: $14 + 25 + 30 + 55 + 100 = 224$.

A fixed-length code would require $\lceil \log_2 6 \rceil = 3$ bits per character, for a total of $100 \times 3 = 300$ bits. Huffman coding saves $300 - 224 = 76$ bits, a reduction of about 25%.

### Encoding and decoding

Encoding counts how often each character occurs in the text, builds the tree and the code table from these frequencies, and replaces each character with its codeword. It also returns the tree, which the decoder needs:

```typescript
export interface HuffmanEncodingResult {
  encoded: string;
  codeTable: HuffmanCodeTable;
  tree: HuffmanNode;
}

export function huffmanEncode(text: string): HuffmanEncodingResult {
  if (text.length === 0) {
    throw new RangeError('text must be non-empty');
  }

  // Count frequencies.
  const frequencies = new Map<string, number>();
  for (const ch of text) {
    frequencies.set(ch, (frequencies.get(ch) ?? 0) + 1);
  }

  const tree = buildHuffmanTree(frequencies);
  const codeTable = buildCodeTable(tree);

  // Encode.
  let encoded = '';
  for (const ch of text) {
    encoded += codeTable.get(ch)!;
  }

  return { encoded, codeTable, tree };
}
```

For readability, our implementation represents the encoded bits as a string of the characters `0` and `1`. A real compressor packs eight bits into each byte, and it stores a description of the code along with the compressed data, because the decoder needs the tree.

Decoding walks the tree from the root, following one edge per bit:

```typescript
export function huffmanDecode(encoded: string, tree: HuffmanNode): string {
  // Special case: single-character tree, whose only codeword is '0'.
  if (tree.kind === 'leaf') {
    let result = '';
    for (const bit of encoded) {
      if (bit !== '0') {
        throw new Error(`unexpected bit '${bit}' for single-character tree`);
      }
      result += tree.char;
    }
    return result;
  }

  let result = '';
  let node: HuffmanInternal = tree;

  for (const bit of encoded) {
    if (bit !== '0' && bit !== '1') {
      throw new Error(`invalid bit '${bit}'`);
    }
    const child = bit === '0' ? node.left : node.right;
    if (child.kind === 'leaf') {
      // End of a codeword: emit its character, restart at the root.
      result += child.char;
      node = tree;
    } else {
      node = child;
    }
  }

  if (node !== tree) {
    throw new Error(
      'encoded string ends in the middle of a codeword',
    );
  }

  return result;
}
```

Because the code is prefix-free, reaching a leaf means that a whole codeword has been read, so the decoder emits the leaf's character and starts again at the root. If the bits run out anywhere other than at the root, the input ended in the middle of a codeword. For example, with the tree above, the bits $1100\,0\,111$ decode to "fed".

### Correctness proof (exchange argument)

We prove that the Huffman algorithm produces an optimal prefix-free code for every alphabet of $n \geq 2$ characters with positive frequencies, however the priority queue breaks ties. The proof uses the variant of the exchange argument that only makes the first choice agree. Lemma 1 is the exchange: it shows that some optimal tree makes the same first merge as the algorithm. Lemma 2 relates the cost of a tree to the cost of the smaller tree left after that merge, and the theorem combines the two by induction on $n$.

Throughout, $x$ and $y$ are two characters of lowest frequency, the two that the algorithm extracts first: $f(x) \leq f(y) \leq f(c)$ for every other character $c$.

**Lemma 1.** There exists an optimal tree in which $x$ and $y$ are siblings at the maximum depth.

_Proof._ First, every internal node of an optimal tree has two children. If an internal node $u$ of a coding tree has only one child, we can replace $u$ by that child. Every leaf below $u$ moves up one level, and since all frequencies are positive, the cost decreases; so a tree with such a node is not optimal. (This also shows that an optimal tree exists. Repeating the replacement turns any coding tree into one whose internal nodes all have two children, at no greater cost. Such a tree with $n$ leaves and $i$ internal nodes has $2i$ edges, two below each internal node, and also $i + n - 1$ edges, one above each node other than the root; so $i = n - 1$. There are therefore only finitely many such trees, and one of least cost among them costs no more than any coding tree.)

Let $T^*$ be an optimal tree. Let $D$ be the maximum depth of a leaf in $T^*$, and let $p$ be a leaf at depth $D$. Since $n \geq 2$, $p$ is not the root, so its parent has a second child $q$. And $q$ is a leaf: if it were an internal node, there would be a leaf below it at depth greater than $D$. So $p$ and $q$ are sibling leaves at the maximum depth.

Finally, we move $x$ and $y$ to $p$ and $q$ by exchanging characters. Suppose characters $c$ and $c'$ are at depths $d \leq d'$ and $f(c) \leq f(c')$. Swapping them, so that $c$ moves down to depth $d'$ and $c'$ moves up to depth $d$, changes the cost by

$$f(c)\,d' + f(c')\,d - f(c)\,d - f(c')\,d' = (f(c) - f(c'))(d' - d) \leq 0,$$

since the first factor is at most 0 and the second at least 0. So moving a less frequent character deeper never increases the cost.

- If $x$ is not at $p$, swap it with the character at $p$. That character has frequency at least $f(x)$, because $x$ has the lowest frequency, and its depth $D$ is at least the depth of $x$. So the cost does not increase.
- Now $x$ is at $p$. If $y$ is not at $q$, swap it with the character at $q$. That character is not $x$, so its frequency is at least $f(y)$, and its depth $D$ is at least the depth of $y$. Again the cost does not increase.

The resulting tree has $x$ and $y$ as sibling leaves at the maximum depth, and its cost is at most $B(T^*)$. Since $T^*$ is optimal, the new tree is optimal too. $\square$

**Lemma 2.** Let $T$ be a coding tree for $C$ in which $x$ and $y$ are sibling leaves. Removing $x$ and $y$ turns their parent into a leaf; we label it with a new character $z$ of frequency $f(z) = f(x) + f(y)$. The result is a coding tree $T'$ for the alphabet $C' = (C \setminus \{x, y\}) \cup \{z\}$ of $n - 1$ characters, and

$$B(T) = B(T') + f(x) + f(y).$$

The same relation holds in the other direction: replacing the leaf $z$ of any coding tree $T'$ for $C'$ by an internal node with children $x$ and $y$ gives a coding tree $T$ for $C$ with $B(T) = B(T') + f(x) + f(y)$.

_Proof._ Every character other than $x$, $y$, and $z$ has the same depth in $T$ and in $T'$, so it contributes the same amount to both costs. And $d_T(x) = d_T(y) = d_{T'}(z) + 1$, so

$$f(x)\,d_T(x) + f(y)\,d_T(y) = (f(x) + f(y))(d_{T'}(z) + 1) = f(z)\,d_{T'}(z) + f(x) + f(y). \quad \square$$

**Theorem.** For every alphabet of $n \geq 2$ characters with positive frequencies, the Huffman algorithm produces an optimal coding tree, and so an optimal prefix-free code, however ties between equal frequencies are broken.

_Proof by induction on the number of characters $n$:_

- **Base case** ($n = 2$). The algorithm returns a root with the two characters as its children, so both codewords have length 1, and $B = f(x) + f(y)$. No prefix-free code does better: an empty codeword would be a prefix of the other codeword, so each codeword has at least one bit.
- **Inductive step** ($n \geq 3$). The algorithm first extracts $x$ and $y$ and merges them into a node $z$ with $f(z) = f(x) + f(y)$. From then on it looks only at the frequencies of the nodes in the queue, never inside them, so its remaining $n - 2$ merges are a run of the algorithm on the alphabet $C'$ of Lemma 2, with $z$ acting as a leaf. (Ties may be broken differently than in a fresh run on $C'$, which is why the theorem is stated for every way of breaking ties.) Let $H'$ be the tree that this run builds; by the inductive hypothesis, it is optimal for $C'$. The final tree $H$ is $H'$ with the leaf $z$ replaced by the node with children $x$ and $y$, so by Lemma 2, $B(H) = B(H') + f(x) + f(y)$.

  Now take an optimal tree $T$ for $C$ in which $x$ and $y$ are siblings, which exists by Lemma 1, and let $T'$ be the tree for $C'$ that Lemma 2 makes from it. Then

  $$B(H) = B(H') + f(x) + f(y) \leq B(T') + f(x) + f(y) = B(T),$$

  where the inequality holds because $H'$ is optimal for $C'$. So $H$ costs no more than an optimal tree, and is optimal. $\square$

### Complexity

Let $n$ be the number of distinct characters.

- **Building the tree:** $O(n \log n)$ time. The $n$ insertions into the heap cost $O(\log n)$ each (amortized, Chapter 11, which still bounds their total). Each iteration of the `while` loop removes two nodes from the heap and inserts one, so the heap shrinks by one node per iteration, from $n$ nodes to 1. That makes $n - 1$ iterations, each with two extractions and one insertion on a heap of at most $n$ nodes, at $O(\log n)$ each.
- **Space:** $O(n)$ for the tree, which has $n$ leaves and $n - 1$ internal nodes, and for the heap.
- **Building the code table:** the traversal visits each of the $2n - 1$ nodes once and builds each codeword once, so it takes $O(n + L)$ time and space, where $L = \sum_{c \in C} d_T(c)$ is the total length of all codewords. A path from the root to a leaf passes through at most all $n - 1$ internal nodes, so no codeword is longer than $n - 1$ bits and $L = O(n^2)$. This bound is reached for very skewed frequencies: $1, 1, 2, 4, 8, \ldots$ give codewords of lengths $1, 2, \ldots, n - 1, n - 1$. For an alphabet of bytes ($n \leq 256$), this cost is negligible.
- **Encoding:** for a text of $m$ characters, counting the frequencies takes $O(m)$ expected time (one `Map` update per character, Chapter 8). After the tree and the table are built, writing the output takes $O(m + b)$ expected time, where $b = B(T)$ is the number of bits produced. For $n \geq 2$, an optimal code is no longer than the fixed-length code, so $b \leq m \lceil \log_2 n \rceil$ (Exercise 17.4); for $n = 1$, $b = m$.
- **Decoding:** $O(b)$ where $b$ is the number of bits in the encoded string, since each bit moves one step down the tree.

## Fractional knapsack

### Problem definition

Given $n$ items, each with a weight $w_i > 0$ and a value $v_i \geq 0$, and a knapsack with capacity $W \geq 0$, maximize the total value of items placed in the knapsack. Unlike the 0/1 knapsack (Chapter 16), here we may take **fractions** of items: for each item $i$, we choose a fraction $x_i \in [0, 1]$, subject to:

$$\sum_{i=1}^{n} x_i \cdot w_i \leq W$$

Maximize:

$$\sum_{i=1}^{n} x_i \cdot v_i$$

### Why greedy works here (but not for 0/1 knapsack)

The fractional knapsack has the greedy-choice property: we should always take as much as possible of the item with the highest value-per-unit-weight ratio $v_i / w_i$.

For the **0/1 knapsack**, this greedy strategy fails. Consider:

- Item A: weight 10, value 60 (ratio 6)
- Item B: weight 20, value 100 (ratio 5)
- Capacity: 20

Greedy by ratio selects item A (ratio 6), getting value 60; the remaining capacity of 10 is too small for B. But the optimal solution takes item B for value 100. The constraint that items cannot be split breaks the greedy-choice property, which is why Chapter 16 solves the 0/1 knapsack with dynamic programming instead.

In the fractional case, if item A doesn't fill the knapsack, we can take part of item B as well — the "fractional freedom" ensures the greedy choice is always safe. Here, greedy takes all of A and half of B, for $60 + 50 = 110$, more than B alone.

### Algorithm

1. Compute the value-to-weight ratio for each item.
2. Sort items by ratio in descending order.
3. Greedily take as much of each item as possible until the knapsack is full.

```typescript
export interface FractionalKnapsackItem {
  weight: number;
  value: number;
}

export interface PackedItem {
  index: number;
  fraction: number;
  weight: number;
  value: number;
}

export interface FractionalKnapsackResult {
  maxValue: number;
  totalWeight: number;
  packedItems: PackedItem[];
}

export function fractionalKnapsack(
  items: readonly FractionalKnapsackItem[],
  capacity: number,
): FractionalKnapsackResult {
  if (capacity < 0) {
    throw new RangeError('capacity must be non-negative');
  }

  // ... (throws a RangeError if a weight is not positive
  //      or a value is negative)

  // Build indexed array and sort by value/weight ratio descending.
  const indexed = items.map((item, i) => ({
    index: i,
    weight: item.weight,
    value: item.value,
    ratio: item.value / item.weight,
  }));
  indexed.sort((a, b) => b.ratio - a.ratio);

  const packedItems: PackedItem[] = [];
  let remaining = capacity;
  let totalValue = 0;
  let totalWeight = 0;

  for (const item of indexed) {
    if (remaining <= 0) break;

    if (item.weight <= remaining) {
      // Take the whole item.
      packedItems.push({
        index: item.index,
        fraction: 1,
        weight: item.weight,
        value: item.value,
      });
      remaining -= item.weight;
      totalValue += item.value;
      totalWeight += item.weight;
    } else {
      // Take a fraction of the item.
      const fraction = remaining / item.weight;
      const fractionalValue = item.value * fraction;
      packedItems.push({
        index: item.index,
        fraction,
        weight: remaining,
        value: fractionalValue,
      });
      totalValue += fractionalValue;
      totalWeight += remaining;
      remaining = 0;
    }
  }

  return { maxValue: totalValue, totalWeight, packedItems };
}
```

The variable `remaining` is the capacity still free. Each item is either taken whole, if it fits, or in the fraction that fills the knapsack exactly, after which the loop stops. In other words, whenever $R$ units of capacity are free, the next item $i$ is taken in the fraction $\min(1, R/w_i)$; once $R = 0$, the remaining items get the fraction 0. Items with equal ratios may be packed in either order; JavaScript's sort is stable, so the code keeps their input order.

### Example

| Item | Weight | Value | Ratio |
|------|--------|-------|-------|
| A | 10 | 60 | 6.0 |
| B | 20 | 100 | 5.0 |
| C | 30 | 120 | 4.0 |

**Capacity:** 50

**Greedy packing (sorted by ratio):**

1. Take all of A: weight 10, value 60. Remaining capacity: 40.
2. Take all of B: weight 20, value 100. Remaining capacity: 20.
3. Take 20/30 of C: weight 20, value $120 \times \frac{20}{30} = 80$. Remaining capacity: 0.

**Total value:** $60 + 100 + 80 = 240$.

Compare with the 0/1 knapsack (no fractions allowed) on the same items. There, the optimum is to take B and C, for weight 50 and value $100 + 120 = 220$; Chapter 16 finds it by dynamic programming. Greedy by ratio would take A and B for value $60 + 100 = 160$, after which C no longer fits. The ability to take fractions yields a strictly higher value, 240.

### Correctness proof (exchange argument)

**Theorem.** Sorting by $v_i / w_i$ and greedily packing yields an optimal solution.

_Proof._ Number the items in the order in which the algorithm sorts them, so that $v_1/w_1 \geq v_2/w_2 \geq \cdots \geq v_n/w_n$. Let $G = (x_1, \ldots, x_n)$ be the fractions taken by the greedy algorithm and $O = (y_1, \ldots, y_n)$ be an optimal solution. If $G = O$, there is nothing to prove. Otherwise, let $j$ be the first index where they differ.

First, $y_j < x_j$. Both solutions take the same fractions of items $1, \ldots, j - 1$, so both have the same capacity $R = W - \sum_{i < j} x_i w_i$ left for items $j, \ldots, n$. The greedy algorithm takes $x_j = \min(1, R / w_j)$. The solution $O$ is feasible, so $y_j \leq 1$ and $y_j w_j \leq R$, that is, $y_j \leq x_j$. Since the two differ, $y_j < x_j$.

Now we change $O$ into a solution $O'$ by raising $y_j$ to $x_j$. This adds the weight $\Delta = (x_j - y_j)\, w_j$ to item $j$, so we must free $\Delta$ units of capacity elsewhere. We first use the capacity that $O$ leaves unused, and if that is not enough, we remove weight from items $j + 1, \ldots, n$ (lowering their fractions $y_k$) until $\Delta$ units have been freed in total. This is always possible. The unused capacity of $O$ is $R$ minus its weight on items $j, \ldots, n$, so its unused capacity plus its weight on items $j + 1, \ldots, n$ is exactly $R - y_j w_j$. Since $x_j w_j \leq R$, this is at least $x_j w_j - y_j w_j = \Delta$.

The exchange does not decrease the value. Item $j$ gains $\Delta$ units of weight, worth $\Delta \cdot v_j/w_j$. Removing $u$ units of weight from an item $k > j$ loses $u \cdot v_k/w_k \leq u \cdot v_j/w_j$, and at most $\Delta$ units are removed in total, so the loss is at most $\Delta \cdot v_j/w_j$. Unused capacity costs nothing to use. So $O'$ is worth at least as much as $O$, which makes it optimal too, and it agrees with $G$ on items $1, \ldots, j$.

Repeating this exchange, each time at a later first difference, transforms $O$ into $G$ in at most $n$ steps without ever decreasing the total value. So $G$ is worth at least as much as the optimal solution $O$, and $G$ is optimal. $\square$

### Complexity

- **Time:** $O(n \log n)$ in the worst case for sorting, as for interval scheduling, plus $O(n)$ for the greedy scan. Total: $O(n \log n)$.
- **Space:** $O(n)$ for the sorted copy with the ratios and for the result.

## When greedy fails

Not every optimization problem admits a greedy solution. Here are instructive examples where the greedy approach fails:

1. **0/1 Knapsack.** As shown above, the greedy-by-ratio strategy is suboptimal. The integer constraint destroys the greedy-choice property.

2. **Longest path in a graph.** Greedily choosing the longest edge at each step does not yield the longest simple path (one that visits no vertex twice). With directed edges $s \to a$ of weight 2, $s \to b$ of weight 1, and $b \to c$ of weight 5, a walk from $s$ that always takes the heaviest edge goes to $a$ and gets stuck with total weight 2, while $s \to b \to c$ has weight 6. Finding a longest simple path is NP-hard, a notion that Chapter 21 makes precise: no efficient algorithm for it is known.

3. **Optimal BST.** Given how often each key is searched for, an optimal binary search tree (Chapter 9) minimizes the total number of comparisons, counting one comparison per level visited. Greedily placing the most frequent key at the root does not achieve this. For keys $1 < 2 < 3$ searched 34, 33, and 33 times, it puts 1 at the root and the other two keys on the two levels below it, for $34 \cdot 1 + 33 \cdot 2 + 33 \cdot 3 = 199$ comparisons, while the tree with root 2 needs only $33 \cdot 1 + 34 \cdot 2 + 33 \cdot 2 = 167$. This requires DP over ranges of keys (similar to matrix chain multiplication in Chapter 16).

The lesson: always prove that the greedy-choice property holds before trusting a greedy algorithm. The proofs in this chapter — "greedy stays ahead" and the exchange argument — are the standard tools for doing so.

## Summary

Greedy algorithms solve optimization problems by making locally optimal choices at each step. They are simpler and typically faster than dynamic programming — often requiring just a sort followed by a linear scan — but they require careful proof that the greedy-choice property holds.

We studied two proof techniques. The **greedy stays ahead** argument shows that the greedy solution never falls behind an optimal solution, step by step, and we applied it to interval scheduling. The **exchange argument** shows that an optimal solution can be transformed without loss into the greedy solution, or into one that makes the first greedy choice, with induction doing the rest. We applied it to fractional knapsack and, in the second form, to Huffman coding.

The three problems in this chapter illustrate the range of greedy applications:

- **Interval scheduling** selects the maximum number of non-overlapping activities by always choosing the one that finishes earliest — an $O(n \log n)$ algorithm.
- **Huffman coding** produces optimal prefix-free binary codes by repeatedly merging the two lowest-frequency subtrees — also $O(n \log n)$.
- **Fractional knapsack** maximizes value by greedily packing items in order of value-to-weight ratio — $O(n \log n)$.

| Problem | Strategy | Time | Space | Proof technique |
|---------|----------|------|-------|-----------------|
| Interval scheduling | Sort by finish time | $O(n \log n)$ | $O(n)$ | Greedy stays ahead |
| Huffman coding | Merge lowest-frequency pairs | $O(n \log n)$ | $O(n)$ | Exchange argument |
| Fractional knapsack | Sort by value/weight ratio | $O(n \log n)$ | $O(n)$ | Exchange argument |

We also contrasted greedy with DP on the knapsack problem: the fractional variant yields to greedy, while the 0/1 variant requires dynamic programming. Recognizing which problems have the greedy-choice property — and which do not — is a fundamental skill in algorithm design.

## Exercises

**Exercise 17.1.** _Weighted interval scheduling._ In the weighted variant, each activity has a value $v_i$, and the goal is to maximize the total value (not the count) of selected non-overlapping activities. Show that the greedy algorithm (sort by finish time) does not solve this problem optimally. Design a dynamic programming algorithm in $O(n \log n)$ time.

**Exercise 17.2.** _Job scheduling with deadlines._ You have $n$ jobs to run one at a time on a single machine, starting at time 0. Each job takes one unit of time and has an integer deadline $d_i \geq 1$ and a penalty $p_i \geq 0$, which is incurred if the job finishes after time $d_i$. Design a greedy algorithm that orders the jobs so as to minimize the total penalty. Prove its correctness.

**Exercise 17.3.** _Optimal merge pattern._ You have $n$ sorted files of sizes $s_1, s_2, \ldots, s_n$. Merging two files of sizes $a$ and $b$ into one file of size $a + b$ costs $a + b$. Find the order of merges that combines all files into one at minimum total cost. How does this relate to Huffman coding?

**Exercise 17.4.** _Huffman vs fixed-width._ Prove that for an alphabet of $n \geq 2$ characters, Huffman coding never uses more bits than a fixed-width encoding with $\lceil \log_2 n \rceil$ bits per character. Under what conditions does it use the same number of bits?

**Exercise 17.5.** _Greedy failure._ Consider the coin-change problem with denominations $\{1, 3, 4\}$ and target amount 6. Show that the greedy algorithm (always use the largest denomination that fits) gives a suboptimal solution. What is the optimal solution?
