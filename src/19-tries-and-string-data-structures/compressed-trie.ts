/**
 * A node in a compressed trie (radix tree / Patricia tree).
 *
 * Unlike a standard trie where each edge carries a single character,
 * a compressed trie stores an entire substring (label) on each edge.
 * This eliminates chains of nodes with a single child, significantly
 * reducing the number of nodes.
 */
export class CompressedTrieNode {
  readonly children = new Map<string, CompressedTrieNode>();
  /** The substring label on the edge from the parent to this node. */
  label: string;
  isEnd = false;

  constructor(label: string) {
    this.label = label;
  }
}

/**
 * A compressed trie (radix tree) for storing and searching strings.
 *
 * A compressed trie is a space-optimized trie in which each edge carries
 * a substring rather than a single character. It maintains the invariant
 *
 *   every node other than the root is an end-of-word node or has at least
 *   two children,
 *
 * so it has at most 2n nodes for n >= 1 stored words. A character is a
 * UTF-16 code unit (what `word[i]` returns).
 *
 * Expected running times (each child lookup is one Map operation), where
 * m = length of the key and l = length of the longest stored word:
 *   - insert(word):       Add a word.                            O(m + l)
 *   - search(word):       Check if a word is stored.             O(m)
 *   - startsWith(prefix): Check if any word has a given prefix.  O(m)
 *   - delete(word):       Remove a word.                         O(m + l)
 *   - autocomplete(prefix, limit): Find words with a prefix.     O(m + L)
 *     for a fixed alphabet, where L is the total length of the returned
 *     words.
 * The l terms come from copying one edge label when an edge is split or
 * two edges are merged.
 *
 * Space: O(N) where N is the total length of all stored words. In practice
 * much less than a standard trie because common prefixes are shared and
 * single-child chains are compressed into one node.
 */
export class CompressedTrie {
  private readonly root = new CompressedTrieNode('');
  private _size = 0;

  /** The number of words stored in the trie. */
  get size(): number {
    return this._size;
  }

  /** True if the trie contains no words. */
  get isEmpty(): boolean {
    return this._size === 0;
  }

  /**
   * Insert a word into the compressed trie.
   * If the word is already present, this is a no-op.
   */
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

  /**
   * Check whether a word is stored in the compressed trie.
   */
  search(word: string): boolean {
    const node = this.findExactNode(this.root, word);
    return node !== null && node.isEnd;
  }

  /**
   * Check whether any stored word starts with the given prefix.
   */
  startsWith(prefix: string): boolean {
    if (prefix.length === 0) return this._size > 0;

    return this.findNodeForPrefix(this.root, prefix) !== null;
  }

  /**
   * Delete a word from the compressed trie.
   * Returns true if the word was found and removed, false otherwise.
   */
  delete(word: string): boolean {
    if (!this.deleteHelper(this.root, word, 0)) return false;
    this._size--;
    return true;
  }

  /**
   * Return all words in the trie that start with the given prefix.
   * Results are returned in lexicographic order.
   *
   * @param prefix - The prefix to match.
   * @param limit  - Maximum number of results (default: Infinity).
   */
  autocomplete(prefix: string, limit = Infinity): string[] {
    const results: string[] = [];

    if (prefix.length === 0) {
      this.collectWords(this.root, '', results, limit);
      return results;
    }

    // Navigate to the node where prefix ends
    const result = this.findNodeForPrefix(this.root, prefix);
    if (result === null) return [];

    // The path from the root to node spells prefix[0..depth) + node.label
    const [node, depth] = result;
    this.collectWords(
      node,
      prefix.slice(0, depth) + node.label,
      results,
      limit,
    );
    return results;
  }

  /**
   * Return all words stored in the trie in lexicographic order.
   */
  allWords(): string[] {
    const results: string[] = [];
    this.collectWords(this.root, '', results, Infinity);
    return results;
  }

  /**
   * Return the total number of nodes in the trie (for testing compression).
   */
  nodeCount(): number {
    return this.countNodes(this.root);
  }

  // ── Private helpers ────────────────────────────────────────────────

  /**
   * Split the edge from parent to child after its first `at` characters
   * (0 < at < child.label.length): put a new node with the first `at`
   * characters as its label between parent and child, and return it.
   * The inverse of mergeWithChild.
   */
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

  /**
   * Follow the path spelled by key from node. Returns the node at which
   * key ends, or null if key leaves the trie or ends partway through an
   * edge label.
   */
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

  /**
   * Navigate the trie for prefix queries. Unlike findExactNode,
   * this also handles the case where the prefix ends in the middle
   * of an edge label.
   *
   * Returns [node, depth], where node is the highest node whose path
   * string starts with prefix, and depth is the length of the path
   * string of node's parent: the path string of node is
   * prefix.slice(0, depth) + node.label (it may be longer than prefix if
   * prefix ends inside node's label). Returns null if no stored word
   * starts with prefix.
   */
  private findNodeForPrefix(
    node: CompressedTrieNode,
    prefix: string,
  ): [CompressedTrieNode, number] | null {
    let offset = 0; // prefix[0..offset) spells the path to node

    for (;;) {
      if (offset === prefix.length) return [node, offset];

      const child = node.children.get(prefix[offset]!);
      if (child === undefined) return null;

      const label = child.label;
      const remaining = prefix.length - offset;

      if (remaining <= label.length) {
        // Prefix ends within or exactly at this label
        if (label.slice(0, remaining) === prefix.slice(offset)) {
          return [child, offset];
        }
        return null;
      }

      // Must match the full label to continue
      if (prefix.slice(offset, offset + label.length) !== label) {
        return null;
      }

      offset += label.length;
      node = child;
    }
  }

  /**
   * Delete word from the subtree of node, where word[0..offset) spells
   * the path from the root to node. Returns true if the word was stored.
   * On the way back up, restores the invariant at each node on the path
   * (except the root, which is exempt).
   */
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

  /**
   * Replace node, which has exactly one child, by that child, prepending
   * node's label to the child's label. The inverse of splitEdge.
   */
  private mergeWithChild(
    parent: CompressedTrieNode,
    key: string,
    node: CompressedTrieNode,
  ): void {
    const onlyChild = [...node.children.values()][0]!;
    onlyChild.label = node.label + onlyChild.label;
    parent.children.set(key, onlyChild);
  }

  /**
   * Collect all words in the subtree rooted at `node`, each prefixed
   * with `currentPrefix`. Stops after collecting `limit` words.
   */
  private collectWords(
    node: CompressedTrieNode,
    currentPrefix: string,
    results: string[],
    limit: number,
  ): void {
    if (results.length >= limit) return;

    if (node.isEnd) {
      results.push(currentPrefix);
      if (results.length >= limit) return;
    }

    const sortedKeys = [...node.children.keys()].sort();
    for (const ch of sortedKeys) {
      const child = node.children.get(ch)!;
      this.collectWords(
        child,
        currentPrefix + child.label,
        results,
        limit,
      );
      if (results.length >= limit) return;
    }
  }

  private countNodes(node: CompressedTrieNode): number {
    let count = 1;
    for (const child of node.children.values()) {
      count += this.countNodes(child);
    }
    return count;
  }
}

/**
 * Return the length of the longest common prefix of a and b[bStart..).
 */
function commonPrefixLength(a: string, b: string, bStart: number): number {
  const len = Math.min(a.length, b.length - bStart);
  let i = 0;
  while (i < len && a[i] === b[bStart + i]) i++;
  return i;
}
