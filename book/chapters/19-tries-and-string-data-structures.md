# Tries and String Data Structures

_The data structures we have studied so far — hash tables, balanced search trees, heaps — work well when keys are atomic values that can be compared or hashed in constant time. But many applications deal with **string** keys: dictionaries, autocomplete systems, IP routing tables, spell checkers, DNA sequence databases. For these, a data structure that exploits the **character-by-character structure** of keys can be far more efficient. The **trie** (from re**trie**val) is such a structure. In this chapter we develop the standard trie, optimize it into a **compressed trie** (radix tree) that eliminates wasted space, survey applications, and briefly introduce suffix arrays for substring search._

## The trie (prefix tree)

### Motivation

Consider storing a dictionary of $n$ words, where the total number of characters across all words is $N$, and answering these queries:

- **Lookup**: Is a given word in the dictionary?
- **Prefix search**: Are there any words starting with a given prefix?
- **Autocomplete**: List all words starting with a given prefix.

A hash table answers lookup in expected $O(m)$ time, where $m$ is the length of the query word (we must hash the entire word). But it cannot answer prefix queries without scanning every stored word. A balanced BST (Chapter 10) stores words in sorted order and can answer prefix queries via range searches, but each comparison costs $O(m)$, so lookup costs $O(m \log n)$.

A trie answers lookup and prefix search in $O(m)$ time, where $m$ is the length of the query, and autocomplete in $O(m)$ time plus time proportional to the total length of the words it lists. These bounds are **independent of the number of stored words** (the complexity analysis below states exactly what they assume). The key insight is that the trie avoids comparing entire keys; instead, it inspects one character at a time.

### Structure

A **trie** (also called a **prefix tree**) is a rooted tree where:

- Each edge is labeled with a single character from the **alphabet** $\Sigma$, the set of characters that keys may contain.
- The edges from a node to its children carry distinct labels, so each node has at most $|\Sigma|$ children (one per character).
- A node may be marked as an **end-of-word** node, indicating that the path from the root to that node spells a complete word.
- The **root** represents the empty prefix.

Because the edges leaving a node carry distinct labels, a string spells at most one path that starts at the root. When that path exists, we call the node at its end the **node for** the string. A word is stored in the trie exactly when its node exists and is an end-of-word node.

The crucial property is **prefix sharing**: words that share a common prefix share the same path from the root. For example, "app", "apple", and "application" all share the path `a → p → p`.

### Operations

**Insert(word).** Starting from the root, follow (or create) the edge labeled with each character of the word. Mark the final node as an end-of-word.

**Search(word).** Starting from the root, follow the edge labeled with each character. If at any point the required edge does not exist, the word is not in the trie. If we reach the end of the word, check whether the current node is marked as an end-of-word.

**StartsWith(prefix).** Like search, but we do not require the final node to be an end-of-word. If we can follow all characters of the prefix, at least one stored word has that prefix.

**Delete(word).** First verify the word exists. Then unmark the end-of-word flag of its node. If that node has no children, it no longer lies on the path to any word, so remove it. Propagate this cleanup upward: if a parent becomes childless and is not itself an end-of-word, remove it too. The root is never removed. This ensures the trie does not retain unnecessary nodes.

**Autocomplete(prefix, limit).** Navigate to the node corresponding to the prefix, then collect all words in the subtree with a depth-first traversal that visits each node before its children (a preorder traversal, as in Chapter 9), stopping after `limit` results.

### Implementation

Our implementation uses a `Map<string, TrieNode>` for each node's children, which supports arbitrary alphabets and avoids wasting space on unused child slots:

```typescript
export class TrieNode {
  readonly children = new Map<string, TrieNode>();
  isEnd = false;
}

export class Trie {
  private readonly root = new TrieNode();
  private _size = 0;

  get size(): number {
    return this._size;
  }

  insert(word: string): void {
    let node = this.root;
    for (const ch of word) {
      let child = node.children.get(ch);
      if (child === undefined) {
        child = new TrieNode();
        node.children.set(ch, child);
      }
      node = child;
    }
    if (!node.isEnd) {
      node.isEnd = true;
      this._size++;
    }
  }

  search(word: string): boolean {
    const node = this.findNode(word);
    return node !== null && node.isEnd;
  }

  startsWith(prefix: string): boolean {
    // Every node except the root lies on the path to a stored word; the
    // root exists even when the trie is empty
    return this._size > 0 && this.findNode(prefix) !== null;
  }

  // ... delete and autocomplete (shown below), isEmpty, allWords

  private findNode(key: string): TrieNode | null {
    let node: TrieNode = this.root;
    for (const ch of key) {
      const child = node.children.get(ch);
      if (child === undefined) return null;
      node = child;
    }
    return node;
  }
}
```

**Insert** iterates character by character, creating child nodes as needed. Each character lookup in the `Map` is $O(1)$ expected time, so the total is $O(m)$. The loop `for (const ch of word)` visits the characters of a string as Unicode code points, so a character such as an emoji, which JavaScript stores as two UTF-16 code units, is still one character and one edge.

**Search** and **startsWith** both call `findNode`, which walks the trie following the key's characters. The difference is that `search` additionally checks the `isEnd` flag. For `startsWith`, reaching a node is enough, because every node other than the root lies on the path to some stored word (`delete` makes sure of this, as we show below). The root is the exception: it exists even when the trie stores no words, so `startsWith` also checks that the trie is not empty, which matters only for the empty prefix.

**Delete** is more involved because we must clean up nodes that are no longer needed:

```typescript
delete(word: string): boolean {
  if (!this.search(word)) return false;
  this.deleteHelper(this.root, [...word], 0);
  this._size--;
  return true;
}

private deleteHelper(
  node: TrieNode,
  chars: string[],
  depth: number,
): boolean {
  if (depth === chars.length) {
    node.isEnd = false;
    return node.children.size === 0;
  }

  const ch = chars[depth]!;
  const child = node.children.get(ch);
  if (child === undefined) return false;

  const shouldDeleteChild = this.deleteHelper(child, chars, depth + 1);

  if (shouldDeleteChild) {
    node.children.delete(ch);
    return node.children.size === 0 && !node.isEnd;
  }

  return false;
}
```

The `deleteHelper` call for `node`, the node for the first `depth` characters of the word, returns `true` when `node` should be removed (it has no children and is not an end-of-word). This propagates up the recursion, cleaning the path. `delete` ignores the value returned for the root, so the root is never removed. It passes the word as the array of its characters, `[...word]`, which splits the string into code points just as `for...of` does in `insert`; indexing the string itself, `word[depth]`, would give UTF-16 code units and would not find the edge for an emoji.

**Autocomplete** navigates to the prefix node and then performs a DFS to collect all words in the subtree:

```typescript
autocomplete(prefix: string, limit = Infinity): string[] {
  const node = this.findNode(prefix);
  if (node === null) return [];

  const results: string[] = [];
  this.collectWords(node, prefix, results, limit);
  return results;
}

private collectWords(
  node: TrieNode,
  prefix: string,
  results: string[],
  limit: number,
): void {
  if (results.length >= limit) return;

  if (node.isEnd) {
    results.push(prefix);
    if (results.length >= limit) return;
  }

  const sortedKeys = [...node.children.keys()].sort();
  for (const ch of sortedKeys) {
    this.collectWords(node.children.get(ch)!, prefix + ch, results, limit);
    if (results.length >= limit) return;
  }
}
```

By iterating children in sorted order, we produce results in lexicographic order: a word is reported before the longer words it is a prefix of, because a node is visited before its subtree, and two words that first differ at some position are reported in the order of their characters at that position, because that is the order in which the children are visited.

### Trace through an example

Let us insert the words "app", "apple", "apply", and "banana" into an initially empty trie.

**After inserting "app":**

```
(root)
  └─ a
     └─ p
        └─ p*
```

An asterisk (`*`) marks end-of-word nodes.

**After inserting "apple":**

```
(root)
  └─ a
     └─ p
        └─ p*
           └─ l
              └─ e*
```

The path `a → p → p` is shared. The new characters `l → e` extend from the existing "app" node.

**After inserting "apply":**

```
(root)
  └─ a
     └─ p
        └─ p*
           └─ l
              ├─ e*
              └─ y*
```

The node for `l` now has two children: `e` (for "apple") and `y` (for "apply").

**After inserting "banana":**

```
(root)
  ├─ a
  │  └─ p
  │     └─ p*
  │        └─ l
  │           ├─ e*
  │           └─ y*
  └─ b
     └─ a
        └─ n
           └─ a
              └─ n
                 └─ a*
```

Now `autocomplete("app")` returns `["app", "apple", "apply"]` — the word "app" itself plus all words in its subtree.

Deletion undoes this. `delete("banana")` unmarks the last `a`, which has no children, so `deleteHelper` returns `true` for it. Each of its ancestors up to `b` in turn loses its only child and is not an end-of-word, so it is removed as well. The root is kept, and the trie is again the one drawn after inserting "apply". If we then call `delete("app")`, the second `p` is unmarked but keeps its child `l`, so no node is removed:

```
(root)
  └─ a
     └─ p
        └─ p
           └─ l
              ├─ e*
              └─ y*
```

### Correctness

The operations rely on two invariants:

1. For every non-empty string $s$, the node for $s$ exists if and only if $s$ is a prefix of some stored word. (The root always exists.)
2. The node for a string is an end-of-word node if and only if the string is stored.

They hold for the empty trie, and from them the queries are correct:

- **`search`** returns `true` exactly when the node for the word exists and is an end-of-word node, which by invariant 2 means that the word is stored.
- **`startsWith`** with a non-empty prefix returns `true` exactly when the node for the prefix exists, which by invariant 1 means that some stored word starts with the prefix. The empty prefix is a prefix of every word, so for it the answer is whether the trie is non-empty.
- **`autocomplete`** traverses the subtree of the node for the prefix $p$, whose nodes are exactly the nodes for the strings that start with $p$. By invariant 2, the end-of-word nodes among them are exactly the stored words that start with $p$, and the traversal reports each of them, until it reaches `limit`.

The updates preserve the invariants:

- **`insert`** creates nodes only for prefixes of the word it inserts, which are prefixes of a stored word from then on, and marks only the node for that word.
- **`delete`** unmarks the node for the word, which keeps invariant 2. Only the nodes for prefixes of the deleted word can stop being prefixes of a stored word, and these are the nodes that `deleteHelper` passes through on its way back up. Going from the bottom up, we show that it removes such a node exactly when the node no longer lies on the path to a stored word. A child of the node that is not on the path of the deleted word still leads to a stored word, by invariant 1. The child on the path, if there is one (every node except the node for the word has one), has just been handled: by the same argument one level down, it was kept exactly when it still leads to a stored word. So the node still leads to a stored word if and only if it is an end-of-word node or has a child left, which is exactly what `deleteHelper` checks before returning `true`.

### Complexity analysis

Let $m$ be the length of the key or prefix given to an operation, $n$ the number of stored words, $N$ their total length, and $|\Sigma|$ the size of the alphabet.

**Time.** `insert`, `search`, `startsWith`, and `findNode` do a constant amount of work for each character of the key, plus one `Map` operation (`get`, and also `set` when `insert` creates a node). A `Map` is a hash table (Chapter 8), so each of these takes expected $O(1)$ time, and the operations take expected $O(m)$ time. `delete` walks down the word twice, once in `search` and once in `deleteHelper`, and on the way back up does constant work and at most one `Map` operation per level, so it also takes expected $O(m)$ time.

`autocomplete` spends expected $O(m)$ time in `findNode`. Let $L$ be the total length of the words it returns. Every node other than the root lies on the path to a stored word, so the traversal finds at least one word in every subtree it enters, unless it has already found `limit` words, in which case it returns at once. So each node it visits is the node for the prefix, or the node for a longer prefix of a returned word $w$, of which there are at most $|w| - m$. Hence it visits at most $L + 1$ nodes. At each of them, it sorts the keys of the node's children, at most $|\Sigma|$ of them, in $O(|\Sigma| \log |\Sigma|)$ time. In total, `autocomplete` takes expected $O(m + L \cdot |\Sigma| \log |\Sigma|)$ time, which is $O(m + L)$ for a fixed alphabet. (Here we count each `prefix + ch` as one step. Where string concatenation copies its operands, an implementation keeps the current path in a single array, appends a character before each recursive call and removes it afterwards, and builds a string only for each word it reports, at a total cost of $O(L)$.)

| Operation | Expected time |
|-----------|------|
| `insert` | $O(m)$ |
| `search` | $O(m)$ |
| `startsWith` | $O(m)$ |
| `delete` | $O(m)$ |
| `autocomplete` | $O(m + L)$ for a fixed alphabet |

None of these bounds depends on $n$ or $N$.

**Space.** Each node holds a flag and a `Map` with one entry per child. Every node except the root is the child of exactly one node, so in a trie with $k$ nodes the maps hold $k - 1$ entries in total, and the trie takes $\Theta(k)$ space. `insert` creates at most one node per character, so $k \leq N + 1$, and the space is $O(N)$, whatever the alphabet. The bound $k = N + 1$ is reached when no two words share a first character. Prefix sharing makes $k$ smaller: the four words of the trace have $N = 19$ characters, but their trie has 13 nodes.

A common alternative stores the children of a node in an array of $|\Sigma|$ slots, indexed by character code. Following an edge is then a single array access, so the time bounds above hold in the worst case, not only in expectation. But every node pays for $|\Sigma|$ slots whether it uses them or not, so the space becomes $\Theta(|\Sigma| \cdot k)$, up to $O(|\Sigma| \cdot N)$. For DNA ($|\Sigma| = 4$) or lowercase English letters ($|\Sigma| = 26$) this is affordable; for arbitrary Unicode text, with over a million possible code points, it is not, which is why our implementation uses a `Map`.

## Compressed tries (radix trees)

### The problem with standard tries

In a standard trie, a chain of nodes with a single child wastes space. Consider storing only the word "internationalization" in a trie: it requires the root plus one node for each of its 20 letters, and every one of these nodes except the last has exactly one child. This is 21 nodes for a single word.

More generally, if the stored words have long unique suffixes, the trie degenerates into long chains. These chains use $O(1)$ space per character but create many nodes, each carrying a child map overhead.

### Compressing single-child chains

A **compressed trie** (also called a **radix tree**; its binary version, over the alphabet $\{0, 1\}$, is known as a **Patricia tree**) eliminates single-child chains by storing an entire substring on each edge rather than a single character. Every label is non-empty, and, as in a standard trie, the labels of the edges leaving a node start with distinct characters. The rule is:

> **Every node other than the root is an end-of-word node or has at least two children.**

If a node has exactly one child and is not an end-of-word, it is merged with that child by concatenating their edge labels. An end-of-word node stays even when it has a single child, because a word ends there: storing "test" and "testing" gives the root a child with label "test", an end-of-word node, whose only child has label "ing". The rule also implies that every leaf is an end-of-word node.

For example, the standard trie for {"romane", "romanus", "romulus", "rubens", "ruber", "rubicon", "rubicundus"} has 28 nodes, many of them in single-child chains. The compressed trie has 14:

```
(root)
  └─ "r"
     ├─ "om"
     │   ├─ "an"
     │   │   ├─ "e"*
     │   │   └─ "us"*
     │   └─ "ulus"*
     └─ "ub"
         ├─ "e"
         │   ├─ "ns"*
         │   └─ "r"*
         └─ "ic"
             ├─ "on"*
             └─ "undus"*
```

Instead of one node per character, each edge carries a substring. A compressed trie that stores $n \geq 1$ words has at most $2n$ nodes. At most $n$ of them are end-of-word nodes. Every other node, except the root, has at least two children. Since every leaf is an end-of-word node, the tree has at most $n$ leaves, and a rooted tree with at most $n$ leaves has at most $n - 1$ nodes with two or more children (Exercise 19.2). Adding the root gives at most $n + (n - 1) + 1 = 2n$ nodes. The example reaches this bound: 7 words, 14 nodes.

### Operations

The operations are conceptually the same as for a standard trie, but each step may match multiple characters at once:

**Insert(word).** Navigate the trie from the root, matching the word against edge labels. At each node, take the edge whose label starts with the next character of the word. There are three cases:

1. **No such edge.** Create a new leaf whose label is the rest of the word.
2. **The label is a prefix of the rest of the word** (possibly all of it). Follow the edge and continue with the characters after the label.
3. **The rest of the word leaves the label partway**, either because it differs from the label at some position or because it ends before the label does. Split the edge there: create a new node whose label is the common part, and move the existing child beneath it with the rest of its label. Continue from the new node. If the word has characters left, the next step is case 1, which adds a new leaf beside the existing child.

When the word has no characters left, mark the node reached as an end-of-word.

**Search(word).** Navigate the trie, matching edge labels character by character. The word is found only if we arrive at a node boundary (not in the middle of an edge label) and the node is marked as an end-of-word.

**StartsWith(prefix).** Like search, but the prefix may end in the middle of an edge label — this is acceptable because the label continues with characters that extend the prefix.

**Delete(word).** Find the node for the word and unmark it. If it now has no children, remove it; this may leave its parent with a single child, and if the parent is not the root and not an end-of-word, merge the parent with that child by concatenating their labels. If instead the unmarked node has exactly one child, merge it with that child. If it has two or more, nothing else changes. This maintains the compressed trie invariant.

### Implementation

The key difference from a standard trie is the **split** operation during insertion. When the remaining word leaves an edge label partway, we must create a new node at that position:

```typescript
export class CompressedTrieNode {
  readonly children = new Map<string, CompressedTrieNode>();
  label: string;
  isEnd = false;

  constructor(label: string) {
    this.label = label;
  }
}
```

Each child in the map is keyed by the **first character** of its label. This allows expected $O(1)$ lookup of the correct child for the next character in the key. In this class a character is a UTF-16 code unit, which is what `word[i]` returns. Unlike `Trie`, the class indexes strings directly throughout; since it does so consistently, any string can be stored, and an emoji simply takes up two characters of a label. The root is a node with the empty label.

`insert` walks down from the root, keeping in `offset` the number of characters of the word matched so far, and handles the three cases:

```typescript
insert(word: string): void {
  let node = this.root;
  let offset = 0; // word[0..offset) spells the path from the root to node

  while (offset < word.length) {
    const firstChar = word[offset]!;
    const child = node.children.get(firstChar);

    if (child === undefined) {
      // Case 1: no edge starts with the next character, so the rest
      // of the word becomes the label of a new leaf
      const leaf = new CompressedTrieNode(word.slice(offset));
      node.children.set(firstChar, leaf);
      node = leaf;
      break;
    }

    const commonLen = commonPrefixLength(child.label, word, offset);
    if (commonLen === child.label.length) {
      // Case 2: the word continues with the whole label: follow the edge
      node = child;
    } else {
      // Case 3: the word leaves the edge after commonLen characters:
      // split the edge there and continue from the new middle node
      node = this.splitEdge(node, child, commonLen);
    }
    offset += commonLen;
  }

  // node is now the node for word
  if (!node.isEnd) {
    node.isEnd = true;
    this._size++;
  }
}

private splitEdge(
  parent: CompressedTrieNode,
  child: CompressedTrieNode,
  at: number,
): CompressedTrieNode {
  const middle = new CompressedTrieNode(child.label.slice(0, at));
  child.label = child.label.slice(at);
  middle.children.set(child.label[0]!, child);
  parent.children.set(middle.label[0]!, middle);
  return middle;
}
```

The helper `commonPrefixLength(label, word, offset)` (not shown) counts how many leading characters `label` shares with the rest of the word, `word[offset..)`. That count is at least 1, because the edge was chosen by its first character, so every iteration advances `offset`, and `splitEdge` is only called with `at` strictly between 0 and `child.label.length`, so both parts of the split label are non-empty. After a split, the loop continues from the new middle node, which has the old child as its only child. If the word is used up, the loop ends and the middle node becomes an end-of-word node. Otherwise the next iteration finds no edge for the next character, because the word differs from the old label right there, and case 1 adds a leaf beside the old child. Either way, the middle node satisfies the rule. Marking the end-of-word node in one place, after the loop, also covers the empty word (the root is marked) and a word that ends exactly at an existing node (case 2 followed by the end of the loop).

Search must check that the word ends exactly at a node boundary — not partway through an edge label:

```typescript
private findExactNode(
  node: CompressedTrieNode,
  key: string,
): CompressedTrieNode | null {
  let offset = 0;

  while (offset < key.length) {
    const child = node.children.get(key[offset]!);
    // The key must continue with the whole label; this also fails
    // when the key ends partway through the label
    if (child === undefined || !key.startsWith(child.label, offset)) {
      return null;
    }
    offset += child.label.length;
    node = child;
  }
  return node;
}
```

`key.startsWith(label, offset)` checks whether the key contains the whole label starting at position `offset`. When the key ends partway through the label, fewer characters remain than the label has, so the check fails, as it should. `search(word)` calls `findExactNode(this.root, word)` and returns whether the node it finds is an end-of-word node.

Delete must maintain the compression invariant by merging nodes when appropriate. `delete(word)` calls `deleteHelper(this.root, word, 0)` and decrements the size if it returns `true`:

```typescript
private deleteHelper(
  node: CompressedTrieNode,
  word: string,
  offset: number,
): boolean {
  if (offset === word.length) {
    // node is the node for word
    if (!node.isEnd) return false;
    node.isEnd = false;
    return true;
  }

  const firstChar = word[offset]!;
  const child = node.children.get(firstChar);
  if (child === undefined || !word.startsWith(child.label, offset)) {
    return false;
  }
  if (!this.deleteHelper(child, word, offset + child.label.length)) {
    return false;
  }

  // child may have lost its end-of-word flag or one of its children
  if (!child.isEnd) {
    if (child.children.size === 0) {
      // child no longer leads to any word: remove it
      node.children.delete(firstChar);
    } else if (child.children.size === 1) {
      // child no longer branches: merge it with its only child
      this.mergeWithChild(node, firstChar, child);
    }
  }
  return true;
}

private mergeWithChild(
  parent: CompressedTrieNode,
  key: string,
  node: CompressedTrieNode,
): void {
  const onlyChild = [...node.children.values()][0]!;
  onlyChild.label = node.label + onlyChild.label;
  parent.children.set(key, onlyChild);
}
```

The recursion goes down the path spelled by the word, following edges exactly as `findExactNode` does, and unmarks the node for the word. Only two nodes can then break the rule: the node for the word, which has lost its flag, and its parent, which may have lost a child. Both lie on the path, and on the way back up each call checks the child it descended into, so both are checked. When a node loses its end-of-word flag (or a child is deleted) and has exactly one remaining child, we merge the node with that child by concatenating their labels and removing the intermediate node; `mergeWithChild` undoes what `splitEdge` does. The root is never the child in such a check, so it is never removed or merged, as the rule allows.

### Design decisions

**Map-based children, keyed by first character.** Each child's label starts with a unique character (since we split on divergence), so the first character serves as a unique key. This gives expected $O(1)$ child lookup.

**Separate `findExactNode` and `findNodeForPrefix`.** Search requires an exact match at a node boundary, while `startsWith` and `autocomplete` allow partial matches within an edge label. We use two different navigation methods to handle these semantics correctly.

**Node count tracking.** The `nodeCount()` method allows testing that the trie is properly compressed — for instance, a single word should result in exactly 2 nodes (root + one leaf), not one node per character.

### Trace through an example

Inserting the seven words of the earlier example, in the order listed, builds the compressed trie drawn there. Every insertion after the first splits an edge. The second column lists the edges that `insert` takes, each with the value of `commonLen` for it:

| Insert | Edges taken (`commonLen`) | Cases | Effect |
|----------------|--------------------------|----------|--------------------------------------------|
| "romane" | none | 1 | New leaf "romane" below the root |
| "romanus" | "romane" (5) | 3, 1 | Split "romane" into "roman" and "e"; new leaf "us" |
| "romulus" | "roman" (3) | 3, 1 | Split "roman" into "rom" and "an"; new leaf "ulus" |
| "rubens" | "rom" (1) | 3, 1 | Split "rom" into "r" and "om"; new leaf "ubens" |
| "ruber" | "r" (1), "ubens" (3) | 2, 3, 1 | Split "ubens" into "ube" and "ns"; new leaf "r" |
| "rubicon" | "r" (1), "ube" (2) | 2, 3, 1 | Split "ube" into "ub" and "e"; new leaf "icon" |
| "rubicundus" | "r" (1), "ub" (2), "icon" (2) | 2, 2, 3, 1 | Split "icon" into "ic" and "on"; new leaf "undus" |

Inserting "ro" into this trie shows the other outcome of case 3: the word leaves the edge "om" after one character and is used up there, so the middle node "o" created by the split becomes an end-of-word node, with the single child "m". Deleting "ro" again unmarks "o", which is left with one child, so `deleteHelper` merges it back into "om", and we are back to the trie drawn above.

Deleting a word stored at a leaf shows the other case of deletion. `delete("romulus")` follows "r", "om", and "ulus", and unmarks the leaf "ulus". Back in the call for the node "om", that leaf has neither the flag nor children, so it is removed. Back in the call for "r", the node "om" is not an end-of-word node and has the single child "an" left, so the two are merged into "oman":

```
(root)
  └─ "r"
     ├─ "oman"
     │   ├─ "e"*
     │   └─ "us"*
     └─ "ub"
         ├─ "e"
         │   ├─ "ns"*
         │   └─ "r"*
         └─ "ic"
             ├─ "on"*
             └─ "undus"*
```

### Complexity

Let $m$, $n$, $N$, and $|\Sigma|$ be as for the standard trie, and let $\ell$ be the length of the longest stored word. As before, the times are expected, because each step from a node to a child is a `Map` lookup.

**Time.** Each iteration of `findExactNode` follows one edge: one `Map` lookup, and a comparison of the label with the next characters of the key, which examines at most as many characters as the label has. The labels on the path are consecutive pieces of the key, except possibly the last one, where the comparison stops after at most as many characters as remain in the key. So all comparisons together examine at most $m$ characters, and since labels are non-empty, at most $m$ edges are followed. `search` therefore takes expected $O(m)$ time, and so does `startsWith`, whose helper `findNodeForPrefix` walks the path in the same way. The walk down in `insert` and in `deleteHelper` costs expected $O(m)$ time by the same argument. On top of it, `insert` creates the label of a new leaf, a copy of at most $m$ characters, and performs at most one split, which copies the split label; `delete` performs at most one merge (the node for the word is merged only if it keeps a child, and its parent only if the node for the word was removed), which builds a label by concatenation. A label can be longer than the key (inserting "r" into a trie that holds only "romane" splits "romane"), so these copies cost $O(\ell)$, and `insert` and `delete` take expected $O(m + \ell)$ time. Implementations that need a strict $O(m)$ bound store each label as a pair of positions in a stored word instead of copying its characters. `autocomplete` visits only nodes for prefixes of the words it returns, as in the standard trie, and takes expected $O(m + L)$ time for a fixed alphabet, where $L$ is the total length of the returned words.

| Operation | Expected time |
|-----------|------|
| `insert` | $O(m + \ell)$ |
| `search` | $O(m)$ |
| `startsWith` | $O(m)$ |
| `delete` | $O(m + \ell)$ |
| `autocomplete` | $O(m + L)$ for a fixed alphabet |

**Space.** The number of nodes is $O(n)$ where $n$ is the number of stored words — a major improvement over the standard trie's $O(N)$ nodes. However, each node stores a substring label, and the total length of all labels is $O(N)$: each character of a label corresponds to a different node of the standard trie for the same words, which has at most $N + 1$ nodes, the root included. So total space is $O(N)$ in terms of characters stored, but with far fewer node objects.

## Standard trie vs. compressed trie

| Property | Standard trie | Compressed trie |
|----------|--------------|-----------------|
| Nodes | At most $N + 1$ | At most $2n$ (for $n \geq 1$) |
| Space with `Map` children (ours) | $O(N)$ | $O(N)$ |
| Space with array children | $O(N \cdot \vert\Sigma\vert)$ | $O(n \cdot \vert\Sigma\vert + N)$ |
| Lookup time | $O(m)$ | $O(m)$ |
| Insert time | $O(m)$ | $O(m + \ell)$ |
| Implementation | Simpler | More complex (splitting/merging) |
| Best for | Small alphabets, many short words | Long words, shared prefixes |

Where $N$ = total characters across all words, $n$ = number of words, $m$ = query length, $\ell$ = length of the longest stored word, $|\Sigma|$ = alphabet size. The times are expected with `Map` children and worst-case with array children.

For most practical applications the compressed trie is preferred because it uses $O(n)$ nodes regardless of word length, and its lookups have the same asymptotic time complexity as in the standard trie.

## Applications

### Autocomplete and search suggestions

The most visible application of tries is autocomplete. When a user types a prefix in a search box, the system queries a trie to find all stored strings matching that prefix. The trie's structure makes this natural: navigate to the prefix node in $O(m)$ time, then enumerate the subtree.

In practice, autocomplete systems augment the trie with **frequency counts** or **ranking scores** at each end-of-word node, so the most popular completions are returned first.

### Spell checking

A trie can serve as the dictionary for a spell checker. Given a misspelled word, we can:

1. **Edit-distance search**: enumerate all words within edit distance 1 or 2 (Chapter 16) by performing DFS on the trie while tracking allowed edits (insertions, deletions, substitutions). This is usually far more efficient than computing edit distance against every dictionary word: words that share a prefix share the work for it, and the search abandons a subtree as soon as its prefix differs from every prefix of the misspelled word by more edits than allowed.
2. **Prefix validation**: as the user types, highlight prefixes that cannot lead to any valid word (the trie returns `startsWith(prefix) = false`).

### IP routing (longest prefix match)

Internet routers must match an incoming IP address against a routing table to determine the next hop. The routing table contains prefixes of various lengths, and the router must find the **longest matching prefix**. A trie indexed on the bits of the IP address solves this efficiently: navigate the trie bit by bit, keeping track of the last end-of-word node encountered. Variants of this trie are widely used for routing tables in software routers.

Compressed tries (specifically, the **Patricia tree** variant) are particularly well-suited here because IP prefixes tend to be long and share common leading bits.

### T9 predictive text

The T9 system for numeric keypads maps each key to several letters (2 → {a, b, c}, 3 → {d, e, f}, etc.). Given a sequence of key presses, T9 must find all dictionary words that match. A trie indexed by the **key mappings** rather than the letters themselves allows efficient lookup.

### Bioinformatics

DNA sequences over the alphabet $\{A, C, G, T\}$ are naturally stored in tries with branching factor 4. Suffix trees and suffix arrays (discussed below) enable fast substring search in genomic databases.

## Suffix arrays (conceptual overview)

While tries excel at prefix queries, many applications require **substring search**: given a text $T$ of length $n$, preprocess it so that queries "Does pattern $P$ appear in $T$?" can be answered quickly. In this section, $n$ is the length of the text and $m$ the length of the pattern.

A **suffix array** $\mathit{SA}$ is a sorted array of all suffixes of $T$, represented by their starting positions: $\mathit{SA}[i]$ is the starting position of the suffix at index $i$ in sorted order. For example, for $T =$ "banana", $\mathit{SA} = [5, 3, 1, 0, 4, 2]$. The last column of the table is explained below:

| $i$ | $\mathit{SA}[i]$ | Suffix | LCP with previous suffix |
|-----|---------|--------|-----|
| 0 | 5 | "a" | |
| 1 | 3 | "ana" | 1 |
| 2 | 1 | "anana" | 3 |
| 3 | 0 | "banana" | 0 |
| 4 | 4 | "na" | 0 |
| 5 | 2 | "nana" | 2 |

A pattern $P$ occurs in $T$ at position $j$ exactly when $P$ is a prefix of the suffix that starts at $j$. In sorted order, the suffixes that start with $P$ are next to each other, so binary search (Chapter 3) finds the first and the last of them, comparing $P$ with the suffix in the middle of the current range at each step. For example, the suffixes that start with "ana" are those at $\mathit{SA}[1] = 3$ and $\mathit{SA}[2] = 1$, so "ana" occurs in "banana" at positions 1 and 3. Each comparison examines at most $m$ characters, so the search takes $O(m \log n)$ time, plus $O(k)$ to list the $k$ occurrences. The **LCP array** stores, for each suffix in $\mathit{SA}$ after the first, the length of its longest common prefix with the previous one, as in the last column of the table. Lengths of common prefixes derived from it let the binary search skip characters it has already matched, which improves the search to $O(m + \log n)$.

**Construction.** The simplest construction sorts the $n$ suffixes with any comparison sort; since comparing two suffixes can examine up to $n$ characters, it takes $O(n^2 \log n)$ time in the worst case. A suffix array can be built in $O(n)$ time using the SA-IS algorithm or in $O(n \log n)$ time using simpler prefix-doubling approaches. The space is $O(n)$ — just an array of integers.

**Relation to suffix trees.** A **suffix tree** is a compressed trie of all suffixes of $T$. It supports $O(m)$ substring queries (faster than suffix arrays without LCP) but uses significantly more space — typically 10-20 times the size of the text. Suffix arrays are the preferred choice in practice due to their compact representation and cache-friendly access patterns.

We do not implement suffix arrays in this chapter, as their construction algorithms are more specialized; CLRS (Chapter 32) treats them in more depth. The key takeaway is that the trie concept extends naturally to substring search when applied to suffixes.

## Summary

A **trie** (prefix tree) is a tree-based data structure that stores strings by their character-by-character structure. Each path from the root to an end-of-word node represents a stored string, and strings that share a common prefix share the same initial path. This yields $O(m)$ lookup, insertion, and deletion, where $m$ is the key length — independent of the number of stored strings. These are expected times when the children of a node are kept in a hash map, as in our implementation, and worst-case times when they are kept in an array of $|\Sigma|$ slots, at the price of $\Theta(|\Sigma|)$ space per node.

A **compressed trie** (radix tree) optimizes the standard trie by collapsing chains of single-child nodes into single edges labeled with substrings. This reduces the node count from $O(N)$ to $O(n)$, where $N$ is the total length of all stored strings and $n$ is the number of strings. Lookups still take $O(m)$ time; insertion and deletion may also copy an edge label when they split or merge an edge, which adds the length of the longest stored word.

Tries are the natural choice for problems involving **prefix queries**: autocomplete, spell checking, IP routing, and predictive text. For **substring queries**, the trie concept extends to suffix trees and suffix arrays, which preprocess a text to enable fast pattern matching.

The trie is one of the most elegant examples of a data structure designed around the structure of the data it stores. Rather than treating keys as opaque objects to be compared or hashed, it decomposes keys into their constituent characters and exploits shared structure. This principle — designing data structures that respect the internal structure of their keys — is a powerful idea that appears throughout Computer Science.

## Exercises

**Exercise 19.1.** Insert the words "bear", "bell", "bid", "bull", "buy", "sell", "stock", "stop" into an empty trie. Draw the resulting trie and count the total number of nodes (including the root). Then repeat the exercise with a compressed trie and compare the node counts.

**Exercise 19.2.** A standard trie whose stored words have $N$ characters in total has at most $N + 1$ nodes, because inserting a character creates at most one node. Prove that every rooted tree has fewer nodes with two or more children than it has leaves, and conclude that a compressed trie storing $n \geq 1$ words has at most $2n$ nodes. (_Hint: a tree with $k$ nodes has $k - 1$ edges, and each node with two or more children is the parent of at least two of them. For the compressed trie, use its rule and the fact that every leaf is an end-of-word node._)

**Exercise 19.3.** Modify the `Trie` class to support **wildcard search**: `search("b.ll")` should match "ball", "bell", "bill", "bull", etc., where `.` matches any single character. What is the time complexity of your solution?

**Exercise 19.4.** You are designing an autocomplete system for a search engine. Each query has an associated frequency count. Describe how to modify the trie to return the top-$k$ most frequent completions of a prefix efficiently. What data would you store at each node? What is the time complexity?

(_Hint: consider storing the top-$k$ completions at each node, or augmenting the trie with a priority queue._)

**Exercise 19.5.** An IP routing table contains the following prefixes (in binary): "0", "01", "011", "1", "10", "100", "1000". Build a compressed trie for these prefixes. Given the IP address "10010110" (in binary), trace the longest-prefix-match lookup and identify which prefix matches.
