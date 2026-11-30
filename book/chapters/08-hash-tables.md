# Hash Tables

_The data structures of the previous chapter (arrays, linked lists, stacks, and queues) can find the element with a given key only by scanning, in $O(n)$ time. Keeping an array sorted allows binary search in $O(\log n)$ time (Chapter 3), but then every insertion and deletion must shift elements, in $O(n)$ time. Binary search trees (Chapter 9), once balanced (Chapter 10), bring all three operations down to $O(\log n)$, but can we do even better? Hash tables achieve expected $O(1)$ time for insertions, deletions, and lookups by using a hash function to compute the index where each element should be stored; the expectation rests on assumptions about the hash function that we will make precise. This makes hash tables one of the most important and widely used data structures in software engineering. In this chapter we explore how hash functions work, how to handle collisions when two keys map to the same index, and how to build hash tables that resize dynamically to maintain their performance guarantees._

## The dictionary problem

Many problems reduce to maintaining a collection of key-value pairs that supports three operations:

- **Insert** a new key-value pair (or update the value if the key exists).
- **Lookup** the value associated with a given key.
- **Delete** a key-value pair.

This is the **dictionary** abstract data type (also called a **map** or **associative array**). JavaScript's built-in `Map` and Python's `dict` are both dictionaries backed by hash tables.

### Direct addressing

The simplest approach is **direct addressing**: use the key itself as an index into an array. If keys are integers in the range $[0, m-1]$, we allocate an array of size $m$ and store the value for key $k$ at index $k$. All three operations are $O(1)$.

```typescript
// Direct-address table for integer keys in [0, m-1]
const table = new Array<string | undefined>(1000);
table[42] = 'Alice';         // insert
const name = table[42];      // lookup — O(1)
table[42] = undefined;       // delete
```

Direct addressing has a fatal flaw: the key space must be small and dense. If keys are strings, or integers in the range $[0, 2^{32}-1]$, allocating an array large enough to hold every possible key is impractical. We need a way to map a large key space into a small array.

## Hash functions

A **hash function** $h$ maps keys from a large universe $U$ to indices in a table of size $m$:

$$h: U \to \{0, 1, \ldots, m - 1\}$$

Given a key $k$, the hash function computes $h(k)$, which is the index (or **bucket**) where the key should be stored. A good hash function has two properties:

1. **Determinism.** The same key always produces the same hash.
2. **Uniformity.** Different keys should spread as evenly as possible across the $m$ buckets, minimizing collisions.

### The division method

The simplest hash function for integer keys is the **division method**:

$$h(k) = k \bmod m$$

This maps any non-negative integer to $[0, m-1]$. The choice of $m$ matters: if $m = 2^p$ is a power of 2, then $k \bmod m$ is just the lowest $p$ bits of $k$, so keys that differ only in their higher bits always collide. For example, with $m = 16$ the keys $0, 16, 32, 48, \ldots$ all land in bucket 0. A prime $m$ that is not too close to a power of 2 avoids this and tends to distribute keys more uniformly.

### The multiplication method

The **multiplication method** avoids the sensitivity to $m$:

$$h(k) = \lfloor m \cdot (k \cdot A \bmod 1) \rfloor$$

where $A$ is a constant in the range $(0, 1)$. Knuth suggests $A \approx (\sqrt{5} - 1) / 2 \approx 0.6180339887$. The expression $k \cdot A \bmod 1$ extracts the fractional part of $k \cdot A$, which is then scaled to $[0, m)$. This method works well regardless of whether $m$ is a power of 2.

### Hashing strings

For string keys, we need to convert a sequence of characters into an integer. A standard approach is a **polynomial rolling hash**:

$$h(s) = \left(\sum_{i=0}^{\ell-1} s[i] \cdot p^{\ell-1-i}\right) \bmod m$$

where $\ell$ is the length of the string $s$, $s[i]$ is the character code at position $i$, $p$ is a prime base (often 31 or 37), and $m$ is the table size. The sum can be computed left to right as $h \leftarrow (h \cdot p + s[i]) \bmod m$, in $O(\ell)$ time. Variants of this idea include the FNV (Fowler–Noll–Vo) hash, which alternates XOR and multiplication to achieve good distribution with simple operations. In the version called **FNV-1a**, each character is processed in two steps: XOR its code into the hash, then multiply the hash by a fixed prime, keeping only the low 32 bits.

### The hash function of our implementations

Both hash tables in this chapter first turn a key into a non-negative 32-bit integer, its **hash code**, and then reduce the hash code to a table index with the division method, `hash(key) % m`. The chaining table uses the function below; the open-addressing table has an identical copy named `primaryHash`.

```typescript
function hash(key: unknown): number {
  if (typeof key === 'number') {
    // Truncate to a 32-bit integer (NaN, Infinity and -0 all become 0),
    // then mix the bits so that the high bits also affect the low bits
    let h = (key | 0) ^ ((key >>> 16) | 0);
    h = Math.imul(h ^ (h >>> 13), 0x45d9f3b);
    h = h ^ (h >>> 16);
    return h >>> 0; // ensure non-negative
  }

  const s = typeof key === 'string' ? key : String(key);
  let h = 0x811c9dc5; // FNV offset basis
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193); // FNV prime
  }
  return h >>> 0;
}
```

String keys are hashed with FNV-1a. The constants `0x811c9dc5` and `0x01000193` are the standard 32-bit FNV offset basis and prime, `^` is bitwise XOR, and `Math.imul(a, b)` multiplies two 32-bit integers and keeps only the low 32 bits of the product, as a hardware multiplication would. The `>>> 0` at the end is a JavaScript idiom that converts a possibly negative 32-bit integer to an unsigned 32-bit integer, ensuring we get a non-negative result suitable for use as an array index.

Number keys are first converted to a 32-bit integer by `key | 0`, which drops any fractional part and all but the low 32 bits. The shifts, XORs, and the multiplication that follow mix the bits, so that the high bits of the integer also influence the low bits of the result. This mixing is what makes it safe for our tables to use a power of 2 for $m$, despite the warning about the division method above: after mixing, keys such as $0, 16, 32, 48, \ldots$ no longer share their low bits. Any other key is converted to a string with `String(key)` and hashed as a string.

These choices keep the code short, but they have two weaknesses worth knowing. Numbers that agree after `key | 0`, such as $1.25$ and $1.5$, or $0$ and $2^{32}$, always collide. And `String` turns every plain object into the same string `"[object Object]"`, so all object keys land in the same bucket and the table degrades to a single linked list. It still works correctly, because keys are compared by identity (as we will see), but each operation becomes $O(n)$.

### Universal hashing

No single hash function can avoid collisions for every possible input. A fixed $h$ spreads the $|U|$ keys of the universe over only $m$ buckets, so some bucket receives at least $|U|/m$ of them, which for a large universe (all strings, say) is far more than any table will ever hold. An adversary who knows the hash function can deliberately choose $n$ of those keys, which all hash to the same bucket, degrading performance to $O(n)$ per operation.

**Universal hashing** defeats this by choosing the hash function randomly from a family of functions at construction time. A family $\mathcal{H}$ of hash functions from $U$ to $\{0, \ldots, m-1\}$ is **universal** if, for any two distinct keys $x \neq y$:

$$\Pr_{h \in \mathcal{H}}[h(x) = h(y)] \leq \frac{1}{m}$$

where the probability is over $h$ chosen uniformly at random from $\mathcal{H}$. The keys are fixed first, possibly by an adversary, and the only randomness is in the choice of $h$, which the adversary does not get to see. Universal families exist. A classic one, for integer keys in $\{0, 1, \ldots, p - 1\}$ where $p > m$ is a prime, consists of the functions

$$h_{a,b}(k) = \bigl((a k + b) \bmod p\bigr) \bmod m, \qquad a \in \{1, \ldots, p - 1\},\; b \in \{0, \ldots, p - 1\},$$

with $a$ and $b$ drawn at random when the table is created. Proving that this family is universal takes a page of modular arithmetic, which we leave to CLRS (Chapter 11).

When the hash function is chosen randomly, no input can consistently cause collisions. In the analysis of chaining below we show that, for any fixed set of keys and a load factor bounded by a constant, the expected cost of every operation is $O(1)$, with the expectation taken over the random choice of $h$.

Our implementations use fixed hash functions rather than a universal family, so they enjoy this guarantee only when the keys behave like random keys; an adversary who reads our source code can still make them slow. Production hash tables take this threat seriously: Python and Rust, for example, hash strings with a function keyed by a secret random seed.

## Collision resolution

Since $|U| > m$, multiple keys will inevitably hash to the same bucket — a **collision**. The two primary strategies for handling collisions are **separate chaining** and **open addressing**.

## Separate chaining

In **separate chaining**, each bucket stores a linked list (or chain) of all key-value pairs that hash to that index. Insertions prepend to the chain (after checking that the key is not already in it); lookups and deletions walk the chain until the key is found or the chain ends. The chains are the singly linked lists of Chapter 7 reduced to bare nodes: a bucket holds only a pointer to the first node of its chain, with no tail pointer and no length, because we only ever add nodes at the head.

### How it works

Consider a hash table with $m = 4$ buckets after inserting keys with hashes as shown:

```
Bucket 0: → (key₁, val₁) → (key₅, val₅) → null
Bucket 1: → (key₂, val₂) → null
Bucket 2: → null
Bucket 3: → (key₃, val₃) → (key₄, val₄) → null
```

Keys 1 and 5 collide at bucket 0; keys 3 and 4 collide at bucket 3. Lookups for key₅ must traverse two nodes in bucket 0.

### Load factor

The **load factor** $\alpha = n / m$ is the average number of elements per bucket, where $n$ is the number of stored entries and $m$ is the number of buckets. Under the **simple uniform hashing assumption** (each key is equally likely to hash to any of the $m$ buckets, independently of where the other keys hash), the expected chain length is $\alpha$.

- If $\alpha$ is bounded by a constant (say, $\alpha \leq 0.75$), the expected time for any operation is $O(1 + \alpha) = O(1)$.
- If we never resize, $\alpha$ grows with $n$, and operations degrade to $O(n)$.

We prove the first claim in the complexity analysis at the end of this section, once we have seen the implementation.

### Implementation

Our `HashTableChaining<K, V>` maintains an array of bucket heads (each either a chain node or `null`) and doubles the array when an insertion finds $\alpha \geq 0.75$:

```typescript
class ChainNode<K, V> {
  constructor(
    public key: K,
    public value: V,
    public next: ChainNode<K, V> | null = null,
  ) {}
}

/** Default initial number of buckets. */
const DEFAULT_CAPACITY = 16;

/** When the load factor reaches this threshold, the table doubles in size. */
const MAX_LOAD_FACTOR = 0.75;

// ... hash(key), shown earlier in this chapter

export class HashTableChaining<K, V> implements Iterable<[K, V]> {
  private buckets: (ChainNode<K, V> | null)[];
  private count = 0;

  constructor(initialCapacity = DEFAULT_CAPACITY) {
    const cap = Math.max(1, initialCapacity);
    this.buckets = new Array<ChainNode<K, V> | null>(cap).fill(null);
  }

  get size(): number {
    return this.count;
  }

  get capacity(): number {
    return this.buckets.length;
  }

  get loadFactor(): number {
    return this.count / this.buckets.length;
  }
```

Two small private helpers decide where a key belongs and when two keys are the same key:

```typescript
  private bucketIndex(key: K): number {
    return hash(key) % this.buckets.length;
  }

  private keysEqual(a: K, b: K): boolean {
    // Object.is handles NaN === NaN and distinguishes +0/-0
    return Object.is(a, b);
  }
```

We use `Object.is` for key comparison rather than `===` because `Object.is` correctly handles the edge case where `NaN === NaN` is `false` but we want `NaN` keys to match. `Object.is` differs from `===` in one more case: it treats `0` and `-0` as different keys. (JavaScript's `Map` uses a third rule, called SameValueZero, which matches `NaN` keys like `Object.is` does but treats `0` and `-0` as the same key.) Objects are compared by identity: two distinct objects with equal contents are different keys.

Whatever equality rule we choose, the hash function must agree with it: equal keys must have equal hash codes, otherwise a lookup could search the wrong bucket for a key that is in the table. Our `hash` is computed from the key alone, so this holds, with one caveat that applies to hash tables in every language: for an object key, `String(key)` calls the object's `toString` method, so the key must not be mutated in a way that changes its hash code while it is in the table.

The `set` method first checks the load factor and resizes if needed. It then searches the chain at the target bucket. If the key is found, its value is updated; otherwise a new node is prepended:

```typescript
  set(key: K, value: V): V | undefined {
    if (this.count / this.buckets.length >= MAX_LOAD_FACTOR) {
      this.resize(this.buckets.length * 2);
    }

    const idx = this.bucketIndex(key);
    let node: ChainNode<K, V> | null = this.buckets[idx]!;

    while (node !== null) {
      if (this.keysEqual(node.key, key)) {
        const old = node.value;
        node.value = value;
        return old;
      }
      node = node.next;
    }

    // Prepend to the bucket chain
    this.buckets[idx] = new ChainNode(key, value, this.buckets[idx]!);
    this.count++;
    return undefined;
  }
```

Because the check runs before every insertion and an insertion adds a single entry, the load factor always stays below $0.75 + 1/m$. When $m$ is a multiple of 4, as it is with the default 16 buckets and every doubling of them, it never exceeds $0.75$.

The `get` and `delete` methods follow the same pattern — compute the bucket index, then walk the chain:

```typescript
  get(key: K): V | undefined {
    const idx = this.bucketIndex(key);
    let node: ChainNode<K, V> | null = this.buckets[idx]!;
    while (node !== null) {
      if (this.keysEqual(node.key, key)) {
        return node.value;
      }
      node = node.next;
    }
    return undefined;
  }

  delete(key: K): boolean {
    const idx = this.bucketIndex(key);
    let node: ChainNode<K, V> | null = this.buckets[idx]!;
    let prev: ChainNode<K, V> | null = null;

    while (node !== null) {
      if (this.keysEqual(node.key, key)) {
        if (prev !== null) {
          prev.next = node.next;
        } else {
          this.buckets[idx] = node.next;
        }
        this.count--;
        return true;
      }
      prev = node;
      node = node.next;
    }
    return false;
  }

  // ... has (like get), clear, keys, values, and the iterator
```

Like `delete` in the singly linked list of Chapter 7, `delete` carries a pointer to the previous node so that it can unlink the node it finds. When that node is the first in its chain, there is no previous node, and the bucket itself is updated to point past it.

All of these methods rely on one invariant: every key in the table appears exactly once, in the chain of bucket `bucketIndex(key)`. `set` maintains it because it searches that chain before prepending a new node, `delete` only unlinks nodes, and `resize` (below) moves every node to the chain of its new bucket. Given the invariant, a key is in the table if and only if it is in the one chain that `get` walks.

### Dynamic resizing

When the load factor reaches the threshold, we allocate a new array with double the capacity and rehash every entry: a key's bucket depends on $m$, so every key has to move to the bucket it hashes to in the new array. We do not need to create new nodes for this. Each node is unlinked from its old chain and prepended to the chain of its new bucket:

```typescript
  private resize(newCapacity: number): void {
    const oldBuckets = this.buckets;
    this.buckets = new Array<ChainNode<K, V> | null>(newCapacity).fill(null);

    for (const bucket of oldBuckets) {
      let node: ChainNode<K, V> | null = bucket ?? null;
      while (node !== null) {
        const next = node.next;
        const idx = this.bucketIndex(node.key);
        node.next = this.buckets[idx] ?? null; // prepend to the new chain
        this.buckets[idx] = node;
        node = next;
      }
    }
  }
```

The loop must save `node.next` before overwriting it, because the assignment `node.next = ...` detaches the node from the rest of its old chain. No key comparisons are needed, since the keys are already known to be distinct, and the number of entries does not change. A resize visits each of the $m$ old buckets once and relinks each of the $n$ nodes once, so it takes $\Theta(n + m)$ time in the worst case, however the keys hash. A single `set` that triggers a resize is therefore expensive, but by the same amortized argument as dynamic arrays (Chapter 7), the cost per insertion averages $O(1)$ over a sequence of operations; we give the details in the complexity analysis below.

### Tracing through an example

Let us trace insertions into a hash table with 8 buckets. To keep the arithmetic visible, we pretend that the hash code of an integer key is the key itself, so that key $k$ goes to bucket $h(k) = k \bmod 8$. (Our real `hash` mixes the bits first and would place these keys in other buckets.) The table never holds more than 3 entries, so the load factor stays below $0.75$ and no resize happens:

| Operation | Hash | Bucket state | Size |
|-----------|:----:|:-------------|:----:|
| `set(5, "a")` | $5 \bmod 8 = 5$ | B5: `(5,"a")` | 1 |
| `set(13, "b")` | $13 \bmod 8 = 5$ | B5: `(13,"b")→(5,"a")` | 2 |
| `set(3, "c")` | $3 \bmod 8 = 3$ | B3: `(3,"c")`, B5: `(13,"b")→(5,"a")` | 3 |
| `set(5, "d")` | $5 \bmod 8 = 5$ | B3: `(3,"c")`, B5: `(13,"b")→(5,"d")` (value updated) | 3 |
| `delete(13)` | $13 \bmod 8 = 5$ | B3: `(3,"c")`, B5: `(5,"d")` | 2 |

Keys 5 and 13 collide at bucket 5, and the newer key 13 is prepended in front of 5. Setting key 5 again walks past 13, finds 5, and updates its value without increasing the size. Deleting key 13 removes the first node of the chain, so bucket 5 is updated to point directly to the node of key 5.

### Complexity analysis

Now that we have seen the implementation, we can justify the claims of the load factor section. The expected bounds for chaining rest on two assumptions:

1. **Hashing a key and comparing two keys take $O(1)$ time.** This holds for numbers and for strings of bounded length. For strings of length $\ell$, both take $O(\ell)$ time, and every bound below is multiplied by $\ell$.
2. **Two distinct keys rarely share a bucket:** for any two distinct keys $x \neq y$, $\Pr[h(x) = h(y)] \leq 1/m$. Under simple uniform hashing, $h(x)$ and $h(y)$ are independent and uniform over the $m$ buckets, so this holds with equality. For a universal family it holds by definition, for any fixed keys, the probability being over the random choice of $h$.

**Expected chain length.** Suppose the table holds the $n$ keys $k_1, \ldots, k_n$, and let $x$ be any key, in the table or not. For each stored key $k_i \neq x$, define the indicator random variable $X_i$ to be 1 if $h(k_i) = h(x)$ and 0 otherwise. Then the number of keys other than $x$ in the chain that $x$ hashes to is $Y = \sum_{i:\, k_i \neq x} X_i$. By linearity of expectation, and because the expected value of an indicator is the probability that it equals 1 (both facts were used in the analysis of randomized quicksort in Chapter 5):

$$\mathbb{E}[Y] = \sum_{i:\, k_i \neq x} \Pr[h(k_i) = h(x)] \leq \sum_{i:\, k_i \neq x} \frac{1}{m}.$$

If $x$ is not in the table, the sum has $n$ terms and $\mathbb{E}[Y] \leq n/m = \alpha$. If $x$ is in the table, it has $n - 1$ terms and $\mathbb{E}[Y] \leq (n-1)/m < \alpha$.

**Cost of each operation.** `get`, `has`, and `delete` compute the bucket index in $O(1)$ time and then walk the chain that $x$ hashes to, doing $O(1)$ work per node. An unsuccessful search walks the whole chain, $Y$ nodes, which is at most $\alpha$ in expectation. A successful search stops at $x$ after at most $Y + 1$ nodes, at most $1 + \alpha$ in expectation. Either way, the expected time is $O(1 + \alpha)$. `delete` adds $O(1)$ work to unlink the node, and `set` adds $O(1)$ work to update the value or prepend a new node, plus the cost of a resize when one is triggered. Since our table keeps $\alpha < 0.75 + 1/m \leq 1.75$, the expected time of every operation, apart from resizes, is $O(1)$.

**Amortized cost of resizing.** A resize from $m$ to $2m$ buckets takes $\Theta(n + m)$ time, which is $\Theta(m)$ because it happens only when $0.75m \leq n < 0.75m + 1$. Starting from $m_0$ buckets, the resizes happen at $m = m_0, 2m_0, 4m_0, \ldots, M$, where $M$ is the number of buckets just before the latest resize. By the finite geometric sum of Chapter 7, their total cost is proportional to

$$m_0 + 2m_0 + 4m_0 + \cdots + M = 2M - m_0 < 2M.$$

When the latest resize happened, the table held at least $0.75M$ entries, and each of them had been added by a different insertion. So if $I$ insertions of new keys have been performed so far, $0.75M \leq I$, that is, $M \leq \tfrac{4}{3}I$, and all resizes together cost $O(I)$: $O(1)$ amortized per insertion. Unlike the bounds above, this one is deterministic; it does not depend on how the keys hash.

**Worst case.** No assumption protects us when all $n$ keys land in the same bucket. Then an operation may walk a chain of $n$ nodes, taking $\Theta(n)$ time.

**Space.** The table stores $n$ nodes and $m$ bucket pointers, $\Theta(n + m)$ in total. The table never shrinks, and it grows only when $n \geq 0.75m$, so $m \leq \max(m_0, \tfrac{8}{3} n_{\max})$, where $n_{\max}$ is the largest number of entries the table has held.

## Open addressing

In **open addressing**, all entries are stored directly in the table array — there are no linked lists. When a collision occurs, we probe a sequence of alternative slots until an empty one is found.

The **probe sequence** for key $k$ must be a permutation of the table indices, so that every slot is eventually tried:

$$h(k, 0), \; h(k, 1), \; h(k, 2), \; \ldots, \; h(k, m-1)$$

We try slot $h(k, 0)$ first; if it is occupied, we try $h(k, 1)$, and so on. Since every entry occupies a slot of its own, $n \leq m$, and the load factor $\alpha = n/m$ can never exceed 1.

### Linear probing

The simplest probing strategy is **linear probing**:

$$h(k, i) = (h'(k) + i) \bmod m$$

where $h'(k)$ is the primary hash. This means we simply try the next slot, then the one after that, wrapping around the end of the array.

Linear probing is cache-friendly because it accesses consecutive memory locations. However, it suffers from **primary clustering**: a contiguous block of occupied slots tends to grow, because any key that hashes into the cluster must probe to its end. Long clusters slow down both insertions and lookups.

### Double hashing

**Double hashing** uses a second hash function to compute the probe step:

$$h(k, i) = (h_1(k) + i \cdot h_2(k)) \bmod m$$

where $h_1$ is the primary hash and $h_2$ determines the step size. Different keys that collide at $h_1$ will usually have different step sizes, and so follow different probe sequences, breaking up clusters.

For double hashing to work correctly, $h_2(k)$ must be coprime to $m$ so that the probe sequence visits every slot. To see why, suppose that two probes $i$ and $j$ with $0 \leq j < i < m$ hit the same slot. Then $m$ divides $(i - j) \cdot h_2(k)$, and since $h_2(k)$ has no common factor with $m$, $m$ must divide $i - j$, which is impossible for $0 < i - j < m$. So the $m$ probes $h(k, 0), \ldots, h(k, m-1)$ hit $m$ different slots, that is, all of them. A common choice is to make $m$ a power of 2 and ensure $h_2(k)$ is always odd, since an odd number has no factor in common with a power of 2.

Our implementation does exactly this. Its capacity is always a power of 2, and its `secondaryHash` computes a second 32-bit hash `h` of the key, with different constants than the primary hash, and turns it into a step with `((h >>> 0) % (capacity - 1)) | 1`. The remainder lies in $[0, m - 2]$, and `| 1` sets its lowest bit, which makes it odd without leaving the range $[1, m - 1]$.

### Tombstones and lazy deletion

A lookup follows the key's probe sequence and stops at the first empty slot, concluding that the key is absent: had the key been inserted, it would have been placed in that empty slot or earlier. This makes deleting from an open-addressed table tricky. Simply clearing a slot would break probe sequences: if key $A$ was placed after probing past slot $s$ (which held key $B$), clearing slot $s$ would make $A$ unreachable, because a lookup for $A$ would stop at $s$.

The solution is **lazy deletion** with **tombstones**. When we delete a key, we mark its slot with a special sentinel value (the tombstone). During lookups, tombstones are treated as occupied (we continue probing past them). During insertions, tombstones can be reused, but only once the insertion has probed on to an empty slot without finding the key: the key might already be stored further along the probe sequence, past the tombstone.

For example, suppose that key₁, key₂, and key₃ all hash to slot 0 and were inserted in that order with linear probing, so that they occupy slots 0, 1, and 2. Deleting key₂ leaves:

```
Slot 0: ── (key₁, val₁)
Slot 1: ── TOMBSTONE       ← deleted entry
Slot 2: ── (key₃, val₃)   ← still reachable past tombstone
Slot 3: ── empty
```

Over time, tombstones accumulate and degrade performance. When we resize the table, tombstones are discarded, restoring clean probe sequences.

### Load factor for open addressing

Open addressing is more sensitive to load factor than chaining. As the table fills up, probe sequences get longer. The classical analysis rests on the **uniform hashing assumption**: the probe sequence of each key is equally likely to be any of the $m!$ permutations of the slots, independently of the other keys. (This is stronger than simple uniform hashing, which speaks only about the first slot.) Under this assumption, at load factor $\alpha < 1$, the expected number of probes for an unsuccessful search is at most:

$$\frac{1}{1 - \alpha}$$

At $\alpha = 0.5$, this is 2 probes. At $\alpha = 0.75$, it is 4. At $\alpha = 0.9$, it is 10. Inserting a new key costs the same, because it, too, probes until it reaches an empty slot.

> **Why at most $1/(1 - \alpha)$ probes?** This derivation can be skipped; the conclusion to keep is the bound itself.
>
> Let the table hold $n < m$ keys, and let $X$ be the number of probes in an unsuccessful search, counting the final probe of an empty slot. The search makes at least $i$ probes exactly when its first $i - 1$ probes all hit occupied slots. The first probe hits an occupied slot with probability $n/m$. Under uniform hashing, given that the first $j$ probes hit occupied slots, the next probe is equally likely to be any of the $m - j$ slots not yet probed, of which $n - j$ are occupied. Multiplying these probabilities:
>
> $$\Pr[X \geq i] = \frac{n}{m} \cdot \frac{n-1}{m-1} \cdots \frac{n-i+2}{m-i+2} \leq \left(\frac{n}{m}\right)^{i-1} = \alpha^{i-1},$$
>
> where each factor satisfies $(n-j)/(m-j) \leq n/m$ because $n \leq m$. Since $X$ takes values in $\{1, 2, 3, \ldots\}$, its expected value equals the sum of the tail probabilities, $\mathbb{E}[X] = \sum_{i \geq 1} \Pr[X \geq i]$: an outcome $X = k$ belongs to exactly $k$ of the events $X \geq 1, X \geq 2, \ldots, X \geq k$, so it contributes $k \cdot \Pr[X = k]$ to the right-hand side, just as it does to $\mathbb{E}[X] = \sum_k k \cdot \Pr[X = k]$. Bounding each term by $\alpha^{i-1}$ and summing the infinite geometric series (Chapter 6):
>
> $$\mathbb{E}[X] = \sum_{i=1}^{\infty} \Pr[X \geq i] \leq \sum_{i=1}^{\infty} \alpha^{i-1} = 1 + \alpha + \alpha^2 + \cdots = \frac{1}{1 - \alpha}.$$

Neither of our probing strategies satisfies the uniform hashing assumption exactly. Double hashing comes close, and in practice its probe counts match $1/(1 - \alpha)$. Linear probing does not: it has only $m$ different probe sequences, one per starting slot, and primary clustering makes it markedly worse at high load factors. Knuth's analysis of linear probing, which assumes only that the starting slots of the keys are uniform and independent, gives approximately

$$\frac{1}{2}\left(1 + \frac{1}{(1 - \alpha)^2}\right)$$

expected probes for an unsuccessful search: 2.5 at $\alpha = 0.5$, 8.5 at $\alpha = 0.75$, and 50.5 at $\alpha = 0.9$. (Its derivation is beyond the scope of this book; see Knuth, *The Art of Computer Programming*, Volume 3, Section 6.4.)

For this reason, open-addressed tables keep the load factor well below 1. Our implementation rebuilds the table when $\alpha$ reaches 0.5, more aggressively than our chaining table, which resizes at 0.75; at $\alpha = 0.5$, even linear probing needs only 2.5 probes on average.

### Implementation

Our `HashTableOpenAddressing<K, V>` supports both linear probing and double hashing:

```typescript
export type ProbingStrategy = 'linear' | 'double-hashing';

const MAX_LOAD_FACTOR = 0.5;
const DEFAULT_CAPACITY = 16;

const TOMBSTONE = Symbol('TOMBSTONE');

interface Slot<K, V> {
  key: K;
  value: V;
}

type BucketEntry<K, V> = Slot<K, V> | typeof TOMBSTONE | undefined;

// ... primaryHash (the same function as hash above), secondaryHash, nextPowerOf2

export class HashTableOpenAddressing<K, V> implements Iterable<[K, V]> {
  private slots: BucketEntry<K, V>[];
  private count = 0;
  private tombstoneCount = 0;
  private readonly strategy: ProbingStrategy;

  constructor(
    initialCapacity = DEFAULT_CAPACITY,
    strategy: ProbingStrategy = 'linear',
  ) {
    this.strategy = strategy;
    const cap = nextPowerOf2(Math.max(1, initialCapacity));
    this.slots = new Array<BucketEntry<K, V>>(cap);
  }
```

Each slot is in one of three states: `undefined` (empty), `TOMBSTONE` (its entry was deleted), or a `Slot` object holding a live entry. A JavaScript `Symbol` is unique, so no key or entry can be mistaken for the tombstone. The table counts live entries in `count` and tombstones in `tombstoneCount`. `nextPowerOf2(n)` returns the smallest power of 2 that is at least $n$, which keeps the capacity a power of 2, as double hashing requires.

The `set` method probes for an empty slot or a matching key:

```typescript
  set(key: K, value: V): V | undefined {
    // Rebuild when live entries + tombstones reach the load factor
    if (
      (this.count + this.tombstoneCount) / this.slots.length >=
      MAX_LOAD_FACTOR
    ) {
      // Grow only if live entries are at least half of the load; otherwise a
      // rebuild at the same size is enough, since it clears all tombstones
      const grow = this.count >= this.tombstoneCount;
      this.rebuild(grow ? this.slots.length * 2 : this.slots.length);
    }

    const cap = this.slots.length;
    const h1 = primaryHash(key) % cap;
    const step = this.strategy === 'double-hashing'
      ? secondaryHash(key, cap) : 1;

    let firstTombstone = -1;
    let idx = h1;

    for (let i = 0; i < cap; i++) {
      const slot = this.slots[idx];

      if (slot === undefined) {
        // Empty slot: key not in table. Insert at tombstone position if
        // found earlier.
        const insertIdx = firstTombstone !== -1 ? firstTombstone : idx;
        this.slots[insertIdx] = { key, value };
        this.count++;
        if (firstTombstone !== -1) {
          this.tombstoneCount--;
        }
        return undefined;
      }

      if (slot === TOMBSTONE) {
        if (firstTombstone === -1) {
          firstTombstone = idx;
        }
      } else if (this.keysEqual(slot.key, key)) {
        const old = slot.value;
        slot.value = value;
        return old;
      }

      idx = (idx + step) % cap;
    }

    // ... fallback for a full table (rebuild and retry), never reached
  }
```

Notice the `firstTombstone` bookkeeping. A tombstone does not end the search, because the key may still be stored further along its probe sequence. So `set` keeps probing until it either finds the key, and updates its value, or reaches an empty slot, which proves that the key is absent. Only then does it insert the key, and if it passed a tombstone on the way, it places the key in the first such tombstone rather than in the empty slot. This recycles tombstones, preventing them from accumulating, and keeps the key close to the start of its probe sequence, so later lookups for it are shorter. The loop runs at most `cap` times, but it always reaches an empty slot before that: the load check at the top of `set` leaves at least one slot empty, and the probe sequence visits every slot. (`keysEqual` is `Object.is`, as in the chaining table.)

`delete` follows the same probe sequence. It returns `false` at the first empty slot, probes past tombstones, and when it finds the key, it replaces the entry with a tombstone instead of clearing the slot:

```typescript
  delete(key: K): boolean {
    const cap = this.slots.length;
    const h1 = primaryHash(key) % cap;
    const step = this.strategy === 'double-hashing'
      ? secondaryHash(key, cap) : 1;

    let idx = h1;
    for (let i = 0; i < cap; i++) {
      const slot = this.slots[idx];
      if (slot === undefined) return false;
      if (slot !== TOMBSTONE && this.keysEqual(slot.key, key)) {
        this.slots[idx] = TOMBSTONE;
        this.count--;
        this.tombstoneCount++;
        return true;
      }
      idx = (idx + step) % cap;
    }
    return false;
  }
```

`get` and `has` call a private method `findSlot` with exactly the same loop, which returns the live slot it finds instead of replacing it.

The rebuild check at the top of `set` counts both live entries and tombstones against the load threshold. For a lookup, a tombstone costs a probe just like a live entry, so the $\alpha$ in the formulas above is the fraction of slots holding either. When the threshold is reached, the table doubles only if live entries make up at least half of the load. Otherwise most of the load is tombstones, and a rebuild at the same size, which drops all of them, is enough. Without this second case, a table that sees many insertions and deletions would keep doubling while holding only a few entries. When we rebuild, tombstones are discarded:

```typescript
  private rebuild(newCapacity: number): void {
    const cap = nextPowerOf2(Math.max(1, newCapacity));
    const oldSlots = this.slots;
    this.slots = new Array<BucketEntry<K, V>>(cap);
    this.count = 0;
    this.tombstoneCount = 0;

    for (const slot of oldSlots) {
      if (slot !== undefined && slot !== TOMBSTONE) {
        this.set(slot.key, slot.value);
      }
    }
  }
```

`rebuild` resets both counters and re-inserts every live entry into the fresh array with `set`, which increments `count` again. The load check inside these calls to `set` never triggers another rebuild, because fewer than half of the new slots are filled before each re-insertion. When the table doubles from $m$ to $2m$ slots, there are at most $m$ live entries, so at most $m - 1$ are in place before the last one is inserted. When it is rebuilt at the same size, the live entries are fewer than the tombstones, so fewer than $m/2$.

### Correctness

All the operations of the open-addressing table rely on one invariant:

_For every stored key $k$, every slot that comes before $k$'s slot in $k$'s probe sequence is non-empty: it holds a live entry or a tombstone._

- **Lookups find every stored key.** `findSlot` and `delete` follow the probe sequence of $k$ and pass over tombstones. If $k$ is stored, the invariant guarantees that no empty slot comes before it, so the search reaches it. Conversely, if the search reaches an empty slot first, $k$ is not in the table.
- **Insertions never create duplicates**, because `set` inserts a key only after reaching an empty slot without meeting the key, which by the same argument proves that the key is absent. Stopping at the first tombstone would not be enough: the key might be stored past it.
- **Insertions preserve the invariant.** The new key goes to the first tombstone or to the empty slot on its probe sequence, and every slot before that one holds a live entry or a tombstone. No slot becomes empty, so the invariant still holds for every other key.
- **Deletions preserve the invariant**, because they turn a live entry into a tombstone, which is still non-empty. Clearing the slot instead could break the invariant for every key whose probe sequence passes through it; this is exactly why we need tombstones.
- **Rebuilds** start from an array of empty slots and insert the keys one by one with `set`, so the invariant holds in the new array too.

### Tracing through linear probing

Let us trace operations on a table of 8 slots using linear probing. As in the chaining trace, we pretend that the hash code of an integer key is the key itself, so that the probe sequence of key $k$ starts at slot $h(k) = k \bmod 8$. Live entries and tombstones never fill more than 3 of the 8 slots, so no rebuild happens:

| Operation | Hash | Probes | Result |
|-----------|:----:|:------:|--------|
| `set(3, "a")` | 3 | 3 | Slot 3 ← `(3,"a")` |
| `set(11, "b")` | 3 | 3→4 | Collision at 3, slot 4 ← `(11,"b")` |
| `set(19, "c")` | 3 | 3→4→5 | Collision at 3,4, slot 5 ← `(19,"c")` |
| `delete(11)` | 3 | 3→4 | Slot 4 ← TOMBSTONE |
| `get(19)` | 3 | 3→4→5 | Probes past tombstone at 4, finds at 5 |
| `set(27, "d")` | 3 | 3→4→5→6 | Passes tombstone at 4; empty slot 6 shows 27 is absent; slot 4 ← `(27,"d")` |

The tombstone at slot 4 ensures that `get(19)` does not stop prematurely after passing the deleted slot. `set(27, "d")` also probes past the tombstone, because 27 could have been stored further along its probe sequence. Only the empty slot 6 proves that it is absent, and then the new entry reuses the tombstone's slot 4, leaving the table without tombstones.

### Complexity analysis

We make the same assumption as for chaining, that hashing and comparing keys take $O(1)$ time, so every operation costs $O(1)$ per probe. Call a slot _in use_ if it holds a live entry or a tombstone. Only an insertion into an empty slot increases the number of slots in use, by one, and the rebuild check runs before it: if half of the slots or more are in use, the table is rebuilt first. After a rebuild, at most a quarter of the slots are in use (we show this below). So in a table created with at least 4 slots (the default is 16), at most half of the slots are in use between operations. (A table created with 1 or 2 slots can be fuller during its first few insertions, which does not matter asymptotically.) By the formulas above, the expected number of probes of a lookup or an insertion is then at most 2 under uniform hashing, a good model for double hashing, and about 2.5 for linear probing. Apart from rebuilds, every operation takes $O(1)$ expected time.

A rebuild into $m'$ slots takes $O(m')$ time to allocate the new array and scan the old one, plus one `set` for each live entry, at $O(1)$ expected time each. Spreading this cost over insertions works as for chaining. A rebuild of a table with $m$ slots happens when exactly $m/2$ of them are in use. If the table doubles, its live entries number at most $m/2 = m'/4$. If it is rebuilt at the same size, they are fewer than the tombstones, so fewer than half of the $m/2$ slots in use, that is, fewer than $m/4 = m'/4$. Either way, right after a rebuild at most $m'/4$ of the $m'$ slots are in use, and the next rebuild happens only when $m'/2$ slots are in use. So at least $m'/4$ insertions into empty slots separate two rebuilds, and they pay for the $O(m')$ rebuild with $O(1)$ amortized time each.

In the worst case, a probe sequence passes every live entry and tombstone before reaching an empty slot, so a single operation takes $O(m)$ time, and a rebuild that re-inserts $n$ keys that all share one probe sequence takes $\Theta(n^2)$ time. The table uses $\Theta(m)$ space. Because it doubles only when live entries fill at least a quarter of the slots, $m$ stays at most $\max(m_0, 8 n_{\max})$, where $m_0$ is the initial capacity and $n_{\max}$ is the largest number of entries the table has held.

## Chaining vs open addressing

| Property | Chaining | Open addressing |
|----------|:--------:|:---------------:|
| Extra memory | A list node with a `next` pointer per entry | No pointers, but many empty slots (at least half at our threshold) |
| Cache performance | Poor (pointer chasing) | Good with linear probing (consecutive slots) |
| Load factor tolerance | Works well up to $\alpha \approx 1$ | Degrades rapidly above $\alpha \approx 0.7$; $\alpha \leq 1$ always |
| Deletion | Simple | Requires tombstones |
| Worst case (all collisions) | $O(n)$ | $O(m)$ |
| Implementation complexity | Simpler | More subtle |

In practice, open addressing with linear probing tends to outperform chaining for moderate load factors thanks to cache locality. The advantage is largest when the entries are stored inside the array itself, as in C++ or Rust; our TypeScript slots hold references to separately allocated `{ key, value }` objects, which dilutes it. Chaining is more forgiving when the load factor varies or when deletions are frequent. Modern high-performance hash maps (like Google's SwissTable or Rust's `HashMap`) use sophisticated open-addressing schemes with SIMD-accelerated probing.

## Applications

Hash tables are ubiquitous. Here are a few classic applications:

### Frequency counting

Count how many times each word appears in a text:

```typescript
function wordFrequency(words: string[]): Map<string, number> {
  const freq = new Map<string, number>();
  for (const word of words) {
    freq.set(word, (freq.get(word) ?? 0) + 1);
  }
  return freq;
}
```

This runs in $O(n)$ expected time, where $n$ is the number of words, if we count hashing and comparing a word as $O(1)$ (that is, for words of bounded length). Without a hash table, we would need $O(n \log n)$ (sorting) or $O(n^2)$ (brute force).

### Two-sum problem

Given an array of numbers and a target sum, find the indices of two elements that add up to the target:

```typescript
function twoSum(nums: number[], target: number): [number, number] | null {
  const seen = new Map<number, number>(); // value → index
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i]!;
    const j = seen.get(complement);
    if (j !== undefined) return [j, i];
    seen.set(nums[i]!, i);
  }
  return null;
}
```

Each element is inserted and looked up once, giving $O(n)$ expected time. Looking up the complement before inserting `nums[i]` ensures that an element is never paired with itself.

### Anagram detection

Two strings are anagrams if they contain the same characters with the same frequencies. We can check this by counting character frequencies in both strings and comparing:

```typescript
function areAnagrams(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const counts = new Map<string, number>();
  for (const ch of a) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  for (const ch of b) {
    const c = (counts.get(ch) ?? 0) - 1;
    if (c < 0) return false;
    counts.set(ch, c);
  }
  return true;
}
```

This takes $O(n)$ expected time, where $n$ is the string length, versus $O(n \log n)$ for sorting both strings and comparing.

### Deduplication

Remove duplicate elements from an array while preserving order:

```typescript
function deduplicate<T>(arr: T[]): T[] {
  const seen = new Set<T>();
  const result: T[] = [];
  for (const item of arr) {
    if (!seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return result;
}
```

A `Set` is essentially a hash table that stores only keys (no values).

## Complexity summary

| Operation | Chaining (expected) | Chaining (worst) | Open addressing (expected) | Open addressing (worst) |
|-----------|:---:|:---:|:---:|:---:|
| Insert | $O(1)$ amortized | $O(n)$ | $O(1)$ amortized | $O(m)$ |
| Lookup | $O(1)$ | $O(n)$ | $O(1)$ | $O(m)$ |
| Delete | $O(1)$ | $O(n)$ | $O(1)$ | $O(m)$ |
| Space | $O(n + m)$ | — | $O(m)$ | — |

The expected $O(1)$ complexities hold under the assumptions that the hash function distributes keys uniformly and the load factor is bounded by a constant. In more detail:

- **Expected columns.** Hashing and comparing keys take $O(1)$ time. For chaining, the keys satisfy simple uniform hashing or the hash function is drawn from a universal family; for open addressing, the bounds come from the uniform hashing assumption (double hashing) and from Knuth's model (linear probing). Our resizing policies keep the load factor bounded, and insertions are $O(1)$ amortized because an occasional insertion triggers a resize.
- **Worst-case columns.** These describe a single operation when the keys collide, not counting resizes. A resize costs $\Theta(n)$ for chaining (it happens only when $n \geq 0.75m$), but a rebuild can cost $\Theta(n^2)$ for open addressing, because it re-probes every key. For open addressing the bound is $O(m)$ rather than $O(n)$, because probe sequences also pass tombstones; our resizing policies keep $m = O(n_{\max})$, where $n_{\max}$ is the largest number of entries the table has held.

## Summary

Hash tables achieve expected $O(1)$ time for insert, lookup, and delete by using a hash function to map keys to array indices. The two main collision resolution strategies are:

- **Separate chaining** stores colliding entries in linked lists at each bucket. It is simple, tolerates high load factors, and handles deletions cleanly. The cost is extra memory for list nodes and poor cache locality.
- **Open addressing** stores all entries directly in the table array, probing for alternative slots on collision. Linear probing is cache-friendly but susceptible to clustering; double hashing eliminates primary clustering at the cost of additional hash computations. Deletions require tombstones to preserve probe sequences.

The **load factor** $\alpha = n/m$ controls performance. Our chaining table resizes when $\alpha$ reaches 0.75; our open-addressed table rebuilds when $\alpha$, counting tombstones, reaches 0.5. Dynamic resizing (doubling the table and rehashing all entries) maintains the load factor within bounds, giving amortized $O(1)$ insertions.

The expected bounds are not unconditional. They assume that keys can be hashed and compared in constant time and that the hash function spreads keys uniformly: either the keys behave randomly, or the hash function is drawn at random from a universal family, which protects against adversarial inputs.

Hash tables are the backbone of frequency counting, deduplication, two-sum–style problems, caching, and countless other applications. Their expected $O(1)$ operations make them the go-to data structure whenever fast key-based access is needed — though their worst-case $O(n)$ behavior means they are not a substitute for balanced search trees when guaranteed performance is required.

In the next chapter, we study **trees and binary search trees**, which support order-based queries that hash tables cannot efficiently answer; with the balancing techniques of Chapter 10, they also guarantee $O(\log n)$ worst-case operations.

## Exercises

**Exercise 8.1.** Implement a function `groupAnagrams(words: string[]): string[][]` that groups an array of words into sub-arrays of anagrams. For example, `groupAnagrams(["eat", "tea", "tan", "ate", "nat", "bat"])` should return `[["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]` (in any order). Use a hash table where the key is the sorted characters of each word.

**Exercise 8.2.** Our open-addressing implementation uses a load factor threshold of 0.5: it rebuilds the table when live entries and tombstones together reach half of the slots. Experiment with different thresholds (0.6, 0.7, 0.8) and measure the average number of probes per lookup on random data, for both probing strategies, separately for keys that are present and keys that are absent. Compare the probe counts for absent keys with the formulas of this chapter. At what point does performance degrade noticeably?

**Exercise 8.3.** Implement a `HashSet<T>` class backed by `HashTableChaining<T, boolean>`. Support `add`, `has`, `delete`, `size`, and iteration. How does this compare to using JavaScript's built-in `Set`?

**Exercise 8.4.** The **cuckoo hashing** scheme uses two hash functions and two tables. Each key has exactly two possible locations — one in each table. If both are occupied during an insertion, one of the existing keys is "kicked out" and re-inserted using its alternate location. Using this description, explain: (a) why lookup is $O(1)$ worst case, (b) under what conditions insertion might fail, and (c) how to handle insertion failures.

**Exercise 8.5.** Our hash function uses FNV-1a for strings and a bit-mixing scheme for numbers. Design an experiment to test how uniformly these functions distribute keys. Generate 10,000 random strings (and separately, 10,000 random integers), hash each into a table of 1,000 buckets, and compute the chi-squared statistic $\chi^2 = \sum_{j=0}^{999} (O_j - E)^2 / E$, where $O_j$ is the number of keys in bucket $j$ and $E = 10$ is the number expected in each bucket. Compare with a theoretically perfect uniform distribution: if every key landed in a bucket chosen independently and uniformly at random, $\chi^2$ would have expected value 999 (one less than the number of buckets) and a standard deviation of about 45. (The function `hash` is private to its module, so copy it into your experiment.)
