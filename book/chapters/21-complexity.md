# Complexity Classes and NP-Completeness

_Throughout this book we have analyzed algorithms by their running time as a function of input size: $O(n \log n)$ for merge sort, $O(V + E)$ for BFS, $O(nW)$ for knapsack. For almost every problem we studied, we found an efficient, polynomial-time solution (the $O(nW)$ bound for knapsack only looks polynomial, as we will see in this chapter). But not every problem seems to have one. Some of the most natural and practically important computational problems appear to resist all attempts at efficient solution. In this chapter we develop the theoretical framework of complexity classes — P, NP, and co-NP — that categorizes problems by the computational resources they require. We then introduce the concept of NP-completeness, which identifies a class of problems that are, in a precise sense, the "hardest" problems in NP. Understanding this theory is essential for every computer scientist: it tells us when to stop searching for an efficient algorithm and instead reach for approximation, heuristics, or special-case solutions._

## Decision problems and languages

Complexity theory is formalized in terms of **decision problems** — problems with a yes/no answer. While this may seem restrictive, every optimization problem has a decision version. For example:

- **Optimization:** Given a complete graph with nonnegative integer edge weights, find a **Hamiltonian cycle** (a cycle that visits every vertex exactly once) of minimum total weight. This is the traveling salesman problem (TSP).
- **Decision:** Given the same graph and an integer $k$, is there a Hamiltonian cycle of total weight $\leq k$?

The decision version is never harder than the optimization version: if we can find an optimal cycle, we answer the decision question by comparing its weight with $k$. So if the decision version is hard, the optimization version is hard too, and this is the direction that the theory of this chapter relies on. The converse also holds, up to a polynomial factor. If $S$ is the sum of all the weights, binary search on $k$ between $0$ and $S$ finds the optimal weight with about $\log_2 S$ calls to an algorithm for the decision version, and $\log_2 S$ is at most about the number of bits needed to write the weights down. (A similar argument, which we omit, finds an optimal cycle itself, not just its weight, with polynomially many further calls.)

Formally, we fix a way to encode inputs as binary strings: integers in binary, graphs as adjacency lists or matrices, and so on. A decision problem then corresponds to a **language** $L \subseteq \{0, 1\}^*$: the set of all binary strings (encodings of inputs) for which the answer is "yes." An algorithm **decides** $L$ if, given any input $x$, it halts and correctly outputs "yes" if $x \in L$ and "no" if $x \notin L$. We use "problem" and "language" interchangeably, and we call the inputs with answer "yes" the **yes-instances** of the problem and the others its **no-instances**.

**Input size.** In complexity theory, the size of an input $x$ is the length $|x|$ of its encoding in bits. For most problems in this book, this measure and the input size of Chapter 2 are polynomially related (each is at most a polynomial in the other), so the choice does not change which running times are polynomial. An array of $n$ numbers, each stored in a fixed number of bits (say 64), takes $\Theta(n)$ bits, and a graph given by adjacency lists takes $O((V + E) \log V)$ bits, so a running time polynomial in $n$, or in $V + E$, is also polynomial in $|x|$. The difference matters when the input contains a number whose *value* the running time depends on. A number $N$ is written with only about $\log_2 N$ bits, so an algorithm that takes time proportional to $N$ takes time exponential in the length of its input. The Sieve of Eratosthenes of Chapter 1, whose input size Chapter 2 takes to be the number $n$ itself, is an example. We return to this point when we discuss pseudo-polynomial algorithms.

## The class P

**Definition.** $\mathbf{P}$ is the class of decision problems solvable by a deterministic Turing machine in time polynomial in the input size $n$:

$$\mathbf{P} = \bigcup_{k \geq 0} \text{DTIME}(n^k)$$

where $\text{DTIME}(t(n))$ is the class of decision problems that a deterministic Turing machine decides in $O(t(n))$ steps on every input of length $n$.

A Turing machine is the simple mathematical model of a computer mentioned in Chapter 1: a finite set of rules that reads and writes symbols on an unbounded tape, one cell at a time. "Deterministic" means that each step is fully determined by the current state, as in an ordinary program. We do not need the details of the model. A Turing machine can simulate a program of the kind we write in this book with only a polynomial slowdown, and vice versa, provided that the numbers the program works with have at most polynomially many bits (true of every algorithm in this book). So P is the same class whichever of these models we use. In practical terms, a problem is in P if there exists an algorithm that solves every instance $x$ in $O(|x|^k)$ time for some constant $k$ that does not depend on the input.

Almost every algorithm in this book runs in polynomial time. Strictly speaking, P contains only decision problems, while most of these algorithms compute more than a yes/no answer; what the table shows is that the decision versions of these problems (such as "is there a path from $s$ to $t$ of weight at most $k$?") are in P:

| Problem | Algorithm | Time |
|---------|-----------|------|
| Sorting | Merge sort | $O(n \log n)$ |
| Shortest path | Dijkstra | $O((V + E) \log V)$ |
| MST | Kruskal | $O(E \log E)$ |
| Maximum flow | Edmonds-Karp | $O(VE^2)$ |
| String matching | KMP | $O(n + m)$ |

P captures the intuitive notion of "efficiently solvable." An $O(n^{100})$ algorithm is technically polynomial but useless in practice. Fortunately, the polynomial-time algorithms known for natural problems usually have small exponents, and when the first polynomial-time algorithm found for a problem has a large exponent, later work has often reduced it.

## The class NP

**Definition.** $\mathbf{NP}$ (Nondeterministic Polynomial time) is the class of decision problems for which a "yes" answer can be **verified** in polynomial time given an appropriate **certificate** (also called a witness).

More precisely, a language $L$ is in NP if there exist an algorithm $V$, the **verifier**, that takes two inputs $x$ and $c$ and runs in time polynomial in $|x|$, and a polynomial $p$, such that for every input $x$:

$$x \in L \iff \exists \, c \text{ with } |c| \leq p(|x|) \text{ such that } V(x, c) = \text{yes}$$

The certificate $c$ is a "proof" that $x$ is a yes-instance, and $V$ checks this proof in polynomial time. The two directions of the equivalence say different things. From left to right: every yes-instance has at least one short certificate that $V$ accepts. From right to left: $V$ cannot be fooled, so on a no-instance it rejects every candidate certificate. Nothing is required about how a certificate could be found; NP only asks that one exists and can be checked quickly.

**Key point:** NP does **not** stand for "not polynomial." It stands for **nondeterministic** polynomial time. A nondeterministic machine is a hypothetical machine that may choose among several possible next steps at each step, and that accepts an input if at least one sequence of choices leads to "yes." Such a machine can "guess" the certificate one bit at a time and then run the verifier, all in polynomial time. Conversely, the choices made on an accepting run serve as a certificate. So the two definitions give the same class; in this chapter we use the verifier definition.

### Examples

Here are some problems in NP. We define them precisely in the section "Classic NP-complete problems" below; the one-line descriptions suffice for now. Graphs are given by adjacency lists, as in Chapter 12, unless the table says otherwise. As in earlier chapters, the verification times count an arithmetic operation or a comparison as one step. Counting bit operations instead multiplies them by at most the number of bits in the numbers involved, so they remain polynomial in $|x|$.

| Problem | Certificate | Verification |
|---------|-------------|--------------|
| HAMILTONIAN CYCLE: does $G$ have a cycle that visits every vertex exactly once? | The vertices in the order the cycle visits them | Every vertex appears exactly once, and consecutive vertices (and the last and the first) are adjacent: $O(V + E)$ |
| SUBSET SUM: do some of the numbers $a_1, \ldots, a_n$ add up to exactly $t$? | The indices of the chosen numbers | The chosen numbers sum to $t$: $O(n)$ |
| SAT: can the variables of a Boolean formula be set so that the formula is true? | A truth value for each variable | Evaluate the formula: linear in its length |
| GRAPH COLORING: can the vertices of $G$ be colored with $k$ colors so that adjacent vertices get different colors? | A color from $\{1, \ldots, k\}$ for each vertex | No edge joins two vertices of the same color: $O(V + E)$ |
| CLIQUE: does $G$ have $k$ vertices that are all adjacent to each other? | A set of $k$ vertices | The vertices are distinct and every pair of them is adjacent: $O(k^2)$ with an adjacency matrix |

### P $\subseteq$ NP

Every problem in P is also in NP. If we can solve a problem in polynomial time, we can certainly verify a "yes" answer in polynomial time — we simply ignore the certificate and solve the problem from scratch. (Formally, the verifier ignores $c$ and runs the polynomial-time algorithm on $x$; the empty string is a certificate for every yes-instance.) The deep open question is whether the converse holds.

## The class co-NP

**Definition.** The **complement** of a decision problem $L$ is the problem $\overline{L}$ with the answers swapped: the yes-instances of $\overline{L}$ are exactly the no-instances of $L$. $\mathbf{co\text{-}NP}$ is the class of decision problems whose complement is in NP. Equivalently, a problem is in co-NP if "no" answers can be verified in polynomial time: every no-instance has a short certificate that a polynomial-time verifier accepts, and no yes-instance has one.

For example, UNSAT ("Is this formula unsatisfiable?") is in co-NP: if the formula is satisfiable, a satisfying assignment serves as a short certificate for a "no" answer to the unsatisfiability question. But proving unsatisfiability — providing a certificate that no satisfying assignment exists — appears to require exponential-length proofs in general. The obvious certificate, a table of all $2^n$ assignments of $n$ variables showing that each one fails, is exponentially long, and no polynomial-length certificate is known.

Every problem in P is in both classes. It is in NP, as we just saw. It is also in co-NP: if $L$ is in P then so is $\overline{L}$ (run the algorithm for $L$ and swap its answer), so $\overline{L}$ is in NP. Hence $\mathbf{P} \subseteq \mathbf{NP} \cap \mathbf{co\text{-}NP}$. Whether $\mathbf{NP} = \mathbf{co\text{-}NP}$ is another major open question in complexity theory. The two open questions are linked: if P = NP, then NP = co-NP, because every $L$ in NP would be in P, so $\overline{L}$ would be in P and hence in NP. Consequently, a proof that NP $\neq$ co-NP would also prove P $\neq$ NP.

## The P versus NP question

The most famous open problem in theoretical Computer Science — and one of the seven Clay Millennium Prize Problems — asks:

> **Is P = NP?**

If P = NP, then every problem whose solution can be efficiently verified can also be efficiently solved. This would have profound consequences, at least in principle (how large they would be in practice depends on the exponents of the polynomial-time algorithms we would get). The public-key cryptography in use today would be insecure, because recovering a secret key from the public information is a search problem whose solutions can be checked efficiently. Many optimization problems in logistics, biology, and AI would become solvable in polynomial time. And finding a mathematical proof, whenever a proof of reasonable length exists, would be not much harder than checking one.

Most researchers believe $\mathbf{P} \neq \mathbf{NP}$, based on decades of failed attempts to find polynomial-time algorithms for problems such as those in the table above. But a proof remains elusive.

## Polynomial-time reductions

To compare the difficulty of problems, we use **polynomial-time reductions**.

**Definition.** A polynomial-time reduction from problem $A$ to problem $B$ (written $A \leq_P B$) is a function $f$, computable in time polynomial in $|x|$, such that for all inputs $x$:

$$x \in A \iff f(x) \in B$$

In words, $f$ transforms every instance of $A$ into an instance of $B$ with the same answer. The direction from left to right says that $f$ maps yes-instances to yes-instances. The direction from right to left says that it maps no-instances to no-instances (equivalently: if $f(x)$ is a yes-instance, then so is $x$). A proof that $f$ is a reduction must check both.

**Example.** A **clique** in a graph is a set of vertices every two of which are adjacent, and an **independent set** is a set of vertices no two of which are adjacent. INDEPENDENT SET asks whether a graph $G$ has an independent set of at least $k$ vertices, and CLIQUE asks whether it has a clique of at least $k$ vertices. Let $\overline{G}$ be the **complement graph** of $G$: it has the same vertices, and two distinct vertices are adjacent in $\overline{G}$ exactly when they are not adjacent in $G$. A set of vertices is independent in $G$ if and only if it is a clique in $\overline{G}$, so $f(G, k) = (\overline{G}, k)$ is a reduction INDEPENDENT SET $\leq_P$ CLIQUE. It maps yes-instances to yes-instances, because an independent set of $G$ is a clique of the same size in $\overline{G}$, and no-instances to no-instances, because a clique of $k$ vertices in $\overline{G}$ would be an independent set of $k$ vertices in $G$. Building $\overline{G}$ takes $O(V^2)$ time.

If $A \leq_P B$, then B is "at least as hard as" A:

- If B is in P, then A is in P. To decide whether $x \in A$, we compute $f(x)$ and run the algorithm for $B$ on it. Suppose $f$ runs in $O(|x|^a)$ time. Then $|f(x)| = O(|x|^a)$, because an algorithm cannot write more output than it takes steps. If the algorithm for $B$ runs in $O(m^b)$ time on inputs of length $m$, the total time is $O(|x|^a) + O(|x|^{ab})$, still a polynomial in $|x|$.
- Equivalently (the contrapositive): if A is not in P, then B is not in P either.

Reductions are **transitive**: if $A \leq_P B$ via $f$ and $B \leq_P C$ via $g$, then $A \leq_P C$ via the function $x \mapsto g(f(x))$. It is computable in polynomial time by the same argument, and $x \in A \iff f(x) \in B \iff g(f(x)) \in C$.

Note the direction of a reduction. $A \leq_P B$ tells us something about $B$ when we already know that $A$ is hard: to show that a problem $B$ is hard, we reduce a problem known to be hard **to** $B$. Reducing $B$ to a hard problem shows nothing about $B$. Every problem in P, however easy, reduces to CLIQUE, for instance: the reduction can solve the instance itself and output a fixed yes-instance or a fixed no-instance of CLIQUE.

## NP-completeness

**Definition.** A problem $B$ is **NP-hard** if every problem $A$ in NP satisfies $A \leq_P B$.

**Definition.** A problem $B$ is **NP-complete** if:

1. $B \in \mathbf{NP}$, and
2. $B$ is NP-hard.

NP-complete problems are the "hardest" problems in NP: if any one of them can be solved in polynomial time, then **every** problem in NP can be solved in polynomial time, and P = NP. (If $B$ is NP-complete and in P, then every $A$ in NP satisfies $A \leq_P B$, so $A$ is in P by the previous section.) Conversely, if P $\neq$ NP, then no NP-complete problem is in P. So either every NP-complete problem has a polynomial-time algorithm, or none of them does.

An NP-hard problem need not be in NP. The **halting problem** (given a program and an input for it, does the program eventually stop?) is an example. It is NP-hard: once we know that SAT, the problem of the next section, is NP-hard, it suffices to reduce SAT to it, and the reduction maps a formula to a program that tries every assignment of the formula's variables, stops if one of them satisfies the formula, and otherwise loops forever. But the halting problem is undecidable (no algorithm solves it, as Turing proved in 1936), so it is certainly not in NP.

We also call an optimization problem NP-hard when its decision version is NP-hard: a polynomial-time algorithm for the optimization problem would solve the decision version, as we saw at the start of the chapter, and hence every problem in NP, in polynomial time. In this sense the optimization problems of Chapter 22 (minimum vertex cover, set cover, and TSP) are NP-hard.

### The Cook-Levin theorem

The foundational result in NP-completeness theory is:

> **Theorem (Cook 1971, Levin 1973).** The Boolean satisfiability problem (SAT) is NP-complete.

A Boolean variable takes the value true or false. A **literal** is a variable $x_i$ or its negation $\overline{x}_i$, which is true exactly when $x_i$ is false. A **clause** is a disjunction (OR, $\lor$) of literals, and a formula in **conjunctive normal form (CNF)** is a conjunction (AND, $\land$) of clauses. For example,

$$\phi = (x_1 \lor \overline{x}_2 \lor x_3) \land (\overline{x}_1 \lor x_2) \land \overline{x}_3$$

is a CNF formula with three clauses.

**SAT:** Given a Boolean formula $\phi$ in conjunctive normal form (CNF), is there a truth assignment to its variables that makes $\phi$ true, that is, makes at least one literal true in every clause?

Such an assignment is called **satisfying**. The formula above is satisfied by $x_1 = x_2 = \text{true}$ and $x_3 = \text{false}$.

SAT is in NP: a satisfying assignment is a certificate, and the verifier evaluates every clause. NP-hardness is the hard part, and we state it without proof; here is the idea. Take any problem $A$ in NP, with its verifier $V$ and polynomial $p$, and an input $x$. The proof builds, in time polynomial in $|x|$, a CNF formula $\phi_x$ whose variables describe a candidate certificate $c$ together with the complete step-by-step computation of $V$ on $(x, c)$, with $V$ modeled as a Turing machine. The clauses of $\phi_x$ say that each step follows from the previous one by $V$'s rules and that the final answer is "yes." Then $\phi_x$ is satisfiable if and only if some certificate makes $V$ answer "yes," that is, if and only if $x \in A$. So $x \mapsto \phi_x$ is a reduction $A \leq_P \text{SAT}$, for every $A$ in NP. Writing out the clauses takes several pages; see Sipser, Section 7.4, or CLRS, Chapter 34. SAT is thus universal: every problem in NP reduces to it.

Once SAT was shown to be NP-complete, the floodgates opened. Proving that a new problem $B$ is NP-complete requires just two steps:

1. Show $B \in \mathbf{NP}$ (exhibit a polynomial-time verifier).
2. Show that some known NP-complete problem $A$ reduces to $B$: $A \leq_P B$. That is, give a construction $f$ that runs in polynomial time, and prove both directions of $x \in A \iff f(x) \in B$.

By transitivity, this means every NP problem reduces to $B$: each problem in NP reduces to $A$, because $A$ is NP-hard, and $A$ reduces to $B$.

## Classic NP-complete problems

Thousands of problems have been shown to be NP-complete. Here are some of the most important, organized by domain. Each of them is in NP, with a certificate like those in the table of the section "The class NP." Of the NP-hardness proofs, we give the one for VERTEX COVER in the next section and leave INDEPENDENT SET and PARTITION to the exercises; for the other problems we state the result and at most sketch the reduction. Most of the omitted reductions are worked out in CLRS, Chapter 34, and in Dasgupta, Papadimitriou, and Vazirani, Chapter 8.

### Boolean satisfiability

**SAT.** Given a CNF formula (conjunction of clauses, each a disjunction of literals), is it satisfiable?

**3-SAT.** A restriction of SAT where each clause has exactly 3 literals (not necessarily distinct). Despite the restriction, 3-SAT remains NP-complete. SAT reduces to 3-SAT by clause splitting: a clause $(\ell_1 \lor \ell_2 \lor \cdots \lor \ell_r)$ with $r > 3$ literals is replaced by the $r - 2$ clauses

$$(\ell_1 \lor \ell_2 \lor y_1) \land (\overline{y}_1 \lor \ell_3 \lor y_2) \land (\overline{y}_2 \lor \ell_4 \lor y_3) \land \cdots \land (\overline{y}_{r-3} \lor \ell_{r-1} \lor \ell_r)$$

with new variables $y_1, \ldots, y_{r-3}$, and a clause with fewer than 3 literals is padded by repeating one of its literals. We omit the proof that this preserves satisfiability. 3-SAT is the starting point for most NP-completeness reductions because its structure is simple yet expressive.

Note that **2-SAT**, where each clause has at most 2 literals, is in P: it can be solved in linear time by computing the strongly connected components (Chapter 12) of a directed graph built from the clauses; we do not give the details. Unless P = NP, the jump from 2 to 3 literals per clause is where tractability breaks down.

### Graph problems

**VERTEX COVER.** Given a graph $G = (V, E)$ and an integer $k$, is there a set $S \subseteq V$ with $|S| \leq k$ such that every edge has at least one endpoint in $S$?

**INDEPENDENT SET.** Given $G$ and $k$, is there a set $S \subseteq V$ with $|S| \geq k$ such that no two vertices in $S$ are adjacent? (Complement of vertex cover: $S$ is independent $\iff$ $V \setminus S$ is a vertex cover.)

**CLIQUE.** Given $G$ and $k$, does $G$ contain a clique of at least $k$ vertices, that is, a complete subgraph on $k$ vertices?

**HAMILTONIAN CYCLE.** Given $G$, does it contain a cycle that visits every vertex exactly once?

**GRAPH COLORING.** Given $G$ and $k$, can the vertices be colored with $k$ colors so that no two adjacent vertices share a color? The problem is NP-complete, and remains NP-complete for every fixed $k \geq 3$. For $k \leq 2$ it is in P: a graph can be colored with 2 colors exactly when it is bipartite, which BFS checks in $O(V + E)$ time (Exercise 12.4).

### Numeric problems

**SUBSET SUM.** Given positive integers $a_1, \ldots, a_n$ (not necessarily distinct) and a target $t$, is there a set of indices $I \subseteq \{1, \ldots, n\}$ such that $\sum_{i \in I} a_i = t$?

**PARTITION.** Given positive integers $a_1, \ldots, a_n$, can the indices be split into two sets whose numbers have equal sums? This is the special case of SUBSET SUM with $t = \frac{1}{2} \sum_{i=1}^{n} a_i$ (when the total is odd, the answer is no), so PARTITION $\leq_P$ SUBSET SUM. Exercise 21.3 asks for a reduction in the other direction, which is the one that shows that PARTITION is NP-hard.

**BIN PACKING.** Given items with positive integer sizes, a bin capacity $C$, and an integer $k$, can the items be packed into $k$ bins so that the sizes in each bin add up to at most $C$?

### Optimization problems (decision versions)

**TRAVELING SALESMAN (TSP).** Given a complete graph with nonnegative integer edge weights and an integer $k$, is there a Hamiltonian cycle of total weight $\leq k$? HAMILTONIAN CYCLE reduces to it: given $G$ with $V$ vertices, give the edges of $G$ weight 1 and the missing edges weight 2, and set $k = V$. A Hamiltonian cycle of $G$ becomes a cycle of weight $V$; conversely, a Hamiltonian cycle has $V$ edges, so one of weight at most $V$ uses only edges of weight 1, which are edges of $G$.

**SET COVER.** Given a universe $U$, a collection of subsets $S_1, \ldots, S_m$, and an integer $k$, is there a sub-collection of $\leq k$ sets whose union is $U$?

## Proving NP-completeness by reduction: a worked example

We prove that **VERTEX COVER** is NP-complete by reducing from 3-SAT.

### Step 1: VERTEX COVER is in NP

**Certificate:** A set $S$ of at most $k$ vertices.
**Verification:** Check $|S| \leq k$ and that every edge $(u, v) \in E$ has $u \in S$ or $v \in S$. With a Boolean array that marks the vertices of $S$, this takes $O(V + E)$ time. $\checkmark$

### Step 2: 3-SAT $\leq_P$ VERTEX COVER

Given a 3-SAT formula $\phi$ with $n$ variables $x_1, \ldots, x_n$ and $m$ clauses $C_1, \ldots, C_m$, we construct a graph $G$ and a number $k$ such that:

$$\phi \text{ is satisfiable} \iff G \text{ has a vertex cover of size } \leq k$$

**Construction:**

1. **Variable gadgets.** For each variable $x_i$, create two vertices $x_i$ and $\overline{x}_i$ connected by an edge. Any vertex cover must include at least one of $\{x_i, \overline{x}_i\}$ — this models the truth assignment.

2. **Clause gadgets.** For each clause $C_j = (\ell_a \lor \ell_b \lor \ell_c)$, create a triangle on three new vertices $a_j, b_j, c_j$. Any vertex cover must include at least 2 of these 3 vertices (if two of them were missing, the edge between them would not be covered).

3. **Connection edges.** Connect $a_j$ to the vertex representing literal $\ell_a$ (that is, $x_i$ if $\ell_a = x_i$, or $\overline{x}_i$ if $\ell_a = \overline{x}_i$). Similarly for $b_j$ and $c_j$. We call the vertex that represents a literal its **literal vertex**.

4. **Set $k = n + 2m$.**

For example, the formula $\phi = (x_1 \lor x_2 \lor x_3) \land (\overline{x}_1 \lor \overline{x}_2 \lor x_3)$ has $n = 3$ variables and $m = 2$ clauses. The construction gives the graph below, with $2 \cdot 3 + 3 \cdot 2 = 12$ vertices, $3 + 6 \cdot 2 = 15$ edges, and $k = 3 + 2 \cdot 2 = 7$.

![The graph built from the formula (x1 OR x2 OR x3) AND (NOT x1 OR NOT x2 OR x3). The middle row holds the three variable gadgets: edges x1 to not-x1, x2 to not-x2, and x3 to not-x3. The triangle a1 b1 c1 of the first clause is above them, and the triangle a2 b2 c2 of the second clause is below them. Connection edges join a1 to x1, b1 to x2, c1 to x3, a2 to not-x1, b2 to not-x2, and c2 to x3. The seven shaded vertices x1, not-x2, x3, b1, c1, a2, c2 form a vertex cover of size k = 7; it corresponds to the satisfying assignment x1 = true, x2 = false, x3 = true.](figures/ch21-vertex-cover-reduction.svg)

**Correctness:**

- ($\Rightarrow$) Suppose $\phi$ has a satisfying assignment. We build a set $S$ of vertices. From each variable gadget, take the literal vertex that is true under the assignment ($x_i$ if $x_i$ is true, $\overline{x}_i$ otherwise): $n$ vertices. Every clause $C_j$ has at least one true literal; choose one, and take the two vertices of the triangle of $C_j$ other than the one connected to the chosen literal: $2m$ vertices. Then $|S| = n + 2m = k$, and every edge is covered. Each variable edge has its true endpoint in $S$. Each triangle edge has at least one endpoint among the two triangle vertices in $S$. Each connection edge starts either at a triangle vertex in $S$, or at the one left out, whose literal is the chosen true literal, so that its literal vertex is in $S$.

- ($\Leftarrow$) Suppose $G$ has a vertex cover $S$ with $|S| \leq k = n + 2m$. The $n$ variable edges and the $m$ triangles have no vertices in common. $S$ contains at least 1 vertex of each variable edge and at least 2 vertices of each triangle, so at least $n + 2m$ vertices in total; hence it contains exactly one of $x_i, \overline{x}_i$ for each $i$ and exactly two vertices of each triangle. Set $x_i$ to true if $x_i \in S$ and to false if $\overline{x}_i \in S$. Then the literal vertices in $S$ are exactly those of the true literals. In each clause $C_j$, one triangle vertex is not in $S$, so its connection edge must be covered by its other endpoint, the literal vertex of a literal of $C_j$. That vertex is in $S$, so the literal is true, and $C_j$ is satisfied. Hence the assignment satisfies $\phi$.

In the example, the assignment $x_1 = \text{true}$, $x_2 = \text{false}$, $x_3 = \text{true}$ satisfies $\phi$. Choosing the true literal $x_1$ in $C_1$ and $\overline{x}_2$ in $C_2$ gives the vertex cover $\{x_1, \overline{x}_2, x_3, b_1, c_1, a_2, c_2\}$ of size 7, shaded in the figure. Both clauses have two true literals under this assignment ($x_3$ is true as well). Taking the triangle vertices of the false literals, as one might first try, would therefore give only one vertex per triangle and leave a triangle edge uncovered; this is why the construction chooses one true literal per clause and takes the other two triangle vertices.

The graph has $2n + 3m$ vertices and $n + 6m$ edges ($n$ variable edges, $3m$ triangle edges, and $3m$ connection edges), and we build it in $O(n + m)$ time, so this is a valid polynomial-time reduction. Since 3-SAT is NP-complete and reduces to VERTEX COVER, and VERTEX COVER is in NP, VERTEX COVER is NP-complete. $\square$

## The reduction landscape

Many NP-completeness proofs follow chains of reductions from SAT or 3-SAT. In the diagram below, an arrow from $A$ to $B$ means $A \leq_P B$, the reduction used to prove that $B$ is NP-hard:

```
SAT
 └─→ 3-SAT
      ├─→ INDEPENDENT SET ──→ CLIQUE
      ├─→ VERTEX COVER
      ├─→ HAMILTONIAN CYCLE ──→ TSP
      ├─→ SUBSET SUM ──→ PARTITION ──→ BIN PACKING
      ├─→ GRAPH COLORING
      └─→ SET COVER
```

Each arrow represents a polynomial-time reduction. In this chapter we proved 3-SAT $\to$ VERTEX COVER, INDEPENDENT SET $\to$ CLIQUE, and HAMILTONIAN CYCLE $\to$ TSP, and sketched SAT $\to$ 3-SAT; Exercises 21.2 and 21.3 add VERTEX COVER $\to$ INDEPENDENT SET (another route to INDEPENDENT SET) and SUBSET SUM $\to$ PARTITION. The other arrows are standard reductions that we only name. The diversity of these problems — spanning logic, graphs, numbers, and optimization — is what makes NP-completeness so remarkable: all these seemingly unrelated problems are computationally equivalent, in the sense that each of them reduces to every other in polynomial time. Each is in NP and therefore reduces to SAT, and SAT reduces to each of them by following the arrows.

## Brute-force illustrations

To make the cost of exhaustive search concrete, we implement brute-force solvers for SUBSET SUM and for the optimization version of TSP. These are educational implementations — they work correctly but have exponential running times that make them impractical for large inputs.

### Subset sum (brute force)

The brute-force approach enumerates all $2^n$ subsets of the input and checks whether any of them sums to the target. It represents a subset of the positions $0, 1, \ldots, n - 1$ by an integer `mask` between $0$ and $2^n - 1$: bit $i$ of `mask` is 1 exactly when element $i$ is in the subset. As `mask` runs through $0, 1, \ldots, 2^n - 1$, it takes every pattern of $n$ bits exactly once, so the loop visits every subset exactly once, starting with the empty subset (`mask` $= 0$).

**Algorithm:**

```
SUBSET-SUM-BRUTE(S, t):
    n ← |S|
    for mask ← 0 to 2^n − 1:
        sum ← 0
        subset ← ∅
        for i ← 0 to n − 1:
            if bit i of mask is set:
                sum ← sum + S[i]
                add S[i] to subset
        if sum = t:
            return (true, subset)
    return (false, ∅)
```

**Implementation:**

```typescript
export interface SubsetSumResult {
  found: boolean;
  subset: number[];
}

export function subsetSum(
  nums: readonly number[],
  target: number,
): SubsetSumResult {
  const n = nums.length;

  if (n > 30) {
    throw new RangeError(
      `input size ${n} is too large for brute-force enumeration (max 30)`,
    );
  }

  const total = 1 << n; // 2^n

  // mask = 0 is the empty subset, mask = total - 1 the whole input.
  for (let mask = 0; mask < total; mask++) {
    let sum = 0;
    const subset: number[] = [];

    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) {
        sum += nums[i]!;
        subset.push(nums[i]!);
      }
    }

    if (sum === target) {
      return { found: true, subset };
    }
  }

  return { found: false, subset: [] };
}
```

The implementation accepts any integers, including negative numbers and duplicates, which generalizes SUBSET SUM as defined above. It returns the first subset that works, in order of increasing `mask`; for `target` $= 0$ that is the empty subset. The limit of 30 elements has two reasons: `1 << n` is computed in 32-bit signed arithmetic, so it overflows for $n \geq 31$ (`1 << 31` is negative), and $2^{30}$ subsets already take minutes to examine.

**Example.** For `nums` $= [3, 7, 1, 8]$ and `target` $= 11$, the function examines the masks in this order (bit 0, which selects `nums[0]` $= 3$, is the rightmost):

| `mask` | Binary | Subset | Sum |
|-------:|:------:|--------|----:|
| 0 | 0000 | $\{\}$ | 0 |
| 1 | 0001 | $\{3\}$ | 3 |
| 2 | 0010 | $\{7\}$ | 7 |
| 3 | 0011 | $\{3, 7\}$ | 10 |
| 4 | 0100 | $\{1\}$ | 1 |
| 5 | 0101 | $\{3, 1\}$ | 4 |
| 6 | 0110 | $\{7, 1\}$ | 8 |
| 7 | 0111 | $\{3, 7, 1\}$ | 11 |

At `mask` $= 7$ the sum equals the target, and the function returns `{ found: true, subset: [3, 7, 1] }`. The subset $\{3, 8\}$ (`mask` $= 9$) also sums to 11, but it comes later. For `target` $= 2$ no subset works, and the function examines all 16 masks before returning `{ found: false, subset: [] }`.

**Complexity:**

- **Time:** $O(2^n \cdot n)$. There are $2^n$ subsets, and building and summing each takes $\Theta(n)$ time, because the inner loop always runs over all $n$ bits. When no subset sums to the target, all $2^n$ masks are examined, so the worst case is $\Theta(2^n \cdot n)$.
- **Space:** $O(n)$ for the current subset.

**Pseudo-polynomial time.** For positive integers, subset sum can also be solved by dynamic programming in the style of the 0/1 knapsack algorithm of Chapter 16 (Exercise 16.2): a table records, for every $i \leq n$ and every $s \leq t$, whether some of the first $i$ numbers sum to exactly $s$. This takes $O(n \cdot t)$ time. That looks polynomial, but it is not polynomial in the input size. The target $t$ is written with only about $\log_2 t$ bits; a target with $b$ bits can be as large as $2^b - 1$, and then $n \cdot t$ is exponential in $b$. As Chapter 16 explains, a running time that is polynomial in the numeric values occurring in the input, but not necessarily in the number of bits that encode them, is called **pseudo-polynomial**. So the dynamic programming algorithm does not put SUBSET SUM in P, and it does not contradict the NP-completeness of SUBSET SUM. The same holds for the $O(nW)$ knapsack algorithm.

NP-complete problems that have pseudo-polynomial algorithms, such as SUBSET SUM, PARTITION, and the decision version of knapsack, are called **weakly NP-complete**: they are hard only when the numbers in the input are very large. Other problems remain NP-complete even when every number in the input is at most a polynomial in the input size. TSP is one: the reduction from HAMILTONIAN CYCLE above uses only the weights 1 and 2. BIN PACKING is another. Such problems are called **strongly NP-complete**. Unless P = NP, they have no pseudo-polynomial algorithm: such an algorithm would run in polynomial time on the instances whose numbers are that small, and those instances alone already form an NP-hard problem.

### Traveling salesman (brute force)

The brute-force TSP solver solves the optimization version: given $n$ cities and a distance matrix `dist`, where `dist[i][j]` is the cost of traveling from city $i$ to city $j$, it finds a **tour** (a Hamiltonian cycle of the complete graph on the cities) of minimum total cost. The matrix need not be symmetric. Every tour passes through city 0, and rotating a tour so that it starts at city 0 does not change its cost. So it suffices to consider the tours that start at city 0, and these correspond one-to-one to the $(n-1)!$ orders of the remaining cities $1, \ldots, n - 1$. The solver generates all these permutations and evaluates each tour.

**Algorithm:**

```
TSP-BRUTE(dist[0..n-1][0..n-1]):
    if n = 1:
        return ((0), 0)
    bestDist ← ∞
    bestTour ← nil
    for each permutation π of {1, 2, ..., n-1}:
        cost ← dist[0][π[0]]
        for i ← 0 to n − 3:
            cost ← cost + dist[π[i]][π[i+1]]
        cost ← cost + dist[π[n−2]][0]
        if cost < bestDist:
            bestDist ← cost
            bestTour ← (0, π[0], ..., π[n−2])
    return (bestTour, bestDist)
```

**Implementation:**

```typescript
export type DistanceMatrix = readonly (readonly number[])[];

export interface TSPResult {
  tour: number[];
  distance: number;
}

export function tspBruteForce(dist: DistanceMatrix): TSPResult {
  const n = dist.length;

  if (n === 0) {
    throw new RangeError('distance matrix must not be empty');
  }

  // ... (check that every row has n entries; throw an Error otherwise)

  if (n > 12) {
    throw new RangeError(
      `input size ${n} is too large for brute-force TSP (max 12)`,
    );
  }

  // Single city: trivial tour.
  if (n === 1) {
    return { tour: [0], distance: 0 };
  }

  // Fix city 0 as start; permute the remaining cities.
  const remaining = Array.from({ length: n - 1 }, (_, i) => i + 1);

  let bestDistance = Infinity;
  let bestTour: number[] = [];

  function tourCost(perm: number[]): number {
    let cost = dist[0]![perm[0]!]!;
    for (let i = 0; i < perm.length - 1; i++) {
      cost += dist[perm[i]!]![perm[i + 1]!]!;
    }
    cost += dist[perm[perm.length - 1]!]![0]!;
    return cost;
  }

  function heapPermute(arr: number[], size: number): void {
    if (size === 1) {
      const cost = tourCost(arr);
      if (cost < bestDistance) {
        bestDistance = cost;
        bestTour = [0, ...arr];
      }
      return;
    }

    for (let i = 0; i < size; i++) {
      heapPermute(arr, size - 1);
      // Swap: if size is even, swap i-th with last; if odd, swap first with last.
      const swapIdx = size % 2 === 0 ? i : 0;
      const temp = arr[swapIdx]!;
      arr[swapIdx] = arr[size - 1]!;
      arr[size - 1] = temp;
    }
  }

  heapPermute(remaining, remaining.length);

  return { tour: bestTour, distance: bestDistance };
}
```

`tourCost(perm)` adds up the $n$ edges of the tour $0 \to$ `perm[0]` $\to \cdots \to$ `perm[n-2]` $\to 0$. (For $n = 2$ the loop does not run, and the cost is `dist[0][1] + dist[1][0]`.) `heapPermute(arr, size)` generates every order of the first `size` entries of `arr`, leaving the entries after them alone, and evaluates the tour for each complete order, which it reaches when `size` $= 1$. It is a variant of **Heap's algorithm** (B. R. Heap, 1963). To put each of the `size` candidates in turn into the last of the first `size` positions, it runs `size` rounds; each round first generates all orders of the first `size` $- 1$ entries recursively, and then swaps a new candidate into position `size` $- 1$. Which entry it swaps in depends on the parity of `size`. The rule is not obvious, but it works, as the following optional note shows.

> **Why does `heapPermute` generate every order exactly once?**
>
> This note can be skipped. The conclusion to keep is that `heapPermute(arr, s)` visits each of the $s!$ orders of the first $s$ entries of `arr` exactly once.
>
> We prove by induction on $s \geq 1$ a stronger claim: `heapPermute(arr, s)` visits every order of the first $s$ entries exactly once and leaves the other entries alone; and when it returns, the first $s$ entries are in their original order if $s$ is odd, and **rotated right by one** position (the last of them moved to the front, the others shifted right) if $s$ is even. For $s = 1$ there is one order, it is visited once, and nothing moves.
>
> Let $s \geq 2$, and let the first $s$ entries be $b_0, b_1, \ldots, b_{s-1}$ at the start. Each of the $s$ rounds of the loop first calls `heapPermute(arr, s - 1)`, which by the induction hypothesis visits every order of the first $s - 1$ entries exactly once, with the entry at position $s - 1$ fixed. So it suffices to show that the $s$ rounds have $s$ different entries at position $s - 1$, and to check the arrangement at the end.
>
> - **$s$ even.** Then $s - 1$ is odd, so each recursive call leaves the first $s - 1$ entries as it found them, and only the swaps move entries. Round $i$ swaps positions $i$ and $s - 1$. Following the swaps, position $s - 1$ holds $b_{s-1}$ while the recursive call of round 0 runs, and $b_{i-1}$ while that of round $i \geq 1$ runs: all $s$ entries, each once. The swap of the last round exchanges position $s - 1$ with itself, and the final arrangement is $b_{s-1}, b_0, b_1, \ldots, b_{s-2}$, rotated right by one.
> - **$s$ odd.** Then $s - 1$ is even, so each recursive call rotates the first $s - 1$ entries right by one, and the swap then exchanges positions 0 and $s - 1$. Together, a round turns $c_0, c_1, \ldots, c_{s-2}, c_{s-1}$ into $c_{s-1}, c_0, \ldots, c_{s-3}, c_{s-2}$: the rotation brings $c_{s-2}$ to the front, and the swap exchanges it with $c_{s-1}$. That is a right rotation of all $s$ entries by one. So while the recursive calls of rounds $0, 1, \ldots, s - 1$ run, position $s - 1$ holds $b_{s-1}, b_{s-2}, \ldots, b_0$: all $s$ entries, each once. After $s$ rotations by one position, the $s$ entries are back in their original order.
>
> In both cases the $s$ rounds visit $(s-1)!$ orders each, with different entries at position $s - 1$, so together they visit all $s \cdot (s-1)! = s!$ orders, each exactly once. $\square$

**Example.** For the symmetric 4-city instance

$$\texttt{dist} = \begin{pmatrix} 0 & 10 & 15 & 20 \\ 10 & 0 & 35 & 25 \\ 15 & 35 & 0 & 30 \\ 20 & 25 & 30 & 0 \end{pmatrix}$$

`heapPermute` generates the $3! = 6$ orders of `remaining` $= [1, 2, 3]$ in this order:

| Order | Tour | Cost |
|-------|------|-----:|
| $[1, 2, 3]$ | $0 \to 1 \to 2 \to 3 \to 0$ | $10 + 35 + 30 + 20 = 95$ |
| $[2, 1, 3]$ | $0 \to 2 \to 1 \to 3 \to 0$ | $15 + 35 + 25 + 20 = 95$ |
| $[3, 1, 2]$ | $0 \to 3 \to 1 \to 2 \to 0$ | $20 + 25 + 35 + 15 = 95$ |
| $[1, 3, 2]$ | $0 \to 1 \to 3 \to 2 \to 0$ | $10 + 25 + 30 + 15 = 80$ |
| $[2, 3, 1]$ | $0 \to 2 \to 3 \to 1 \to 0$ | $15 + 30 + 25 + 10 = 80$ |
| $[3, 2, 1]$ | $0 \to 3 \to 2 \to 1 \to 0$ | $20 + 30 + 35 + 10 = 95$ |

The first tour of cost 80 is found at $[1, 3, 2]$, and the tie at $[2, 3, 1]$ does not replace it because the comparison `cost < bestDistance` is strict, so the function returns `{ tour: [0, 1, 3, 2], distance: 80 }`. Each tour appears twice, once in each direction: $[1, 3, 2]$ and $[2, 3, 1]$ are the same cycle traversed in opposite directions. The solver evaluates both because for an asymmetric matrix the two directions can have different costs; for a symmetric matrix only $(n-1)!/2$ of the tours are distinct.

**Complexity:**

- **Time:** $\Theta(n!)$. The recursion tree of `heapPermute` has one leaf per order, $(n-1)!$ in all, and since every internal node has at least two children, it has fewer than $2 \cdot (n-1)!$ nodes. Apart from its recursive calls, a call does $O(1)$ work per child (one swap), so generating the orders takes $O((n-1)!)$ time in total. Each leaf evaluates a tour in $\Theta(n)$ time and possibly copies it into `bestTour` in $O(n)$ time. The total is $\Theta(n \cdot (n-1)!) = \Theta(n!)$, for every input with $n \geq 2$.
- **Space:** $O(n)$: the recursion depth is $n - 1$, and `remaining` and `bestTour` have $n - 1$ and $n$ entries.

The factorial growth makes this approach completely impractical beyond about 12–15 cities:

| $n$ | $(n-1)!$ permutations |
|-----|----------------------:|
| 5 | 24 |
| 8 | 5,040 |
| 10 | 362,880 |
| 12 | 39,916,800 |
| 15 | 87,178,291,200 |
| 20 | $\approx 1.2 \times 10^{17}$ |

Our implementation refuses more than 12 cities: twelve take a few seconds, and each additional city multiplies the running time by about $n$.

For practical TSP instances (hundreds or thousands of cities), we need approximation algorithms (Chapter 22), branch-and-bound, or metaheuristics like simulated annealing and genetic algorithms. Branch and bound, in particular, can be remarkably effective on instances that arise in practice: combined with bounds from linear programming, it has solved instances with tens of thousands of cities to proven optimality, although its worst case is still exponential.

## Coping with NP-hardness

When faced with an NP-hard problem, giving up is not the answer. NP-hardness is a statement about the worst case: unless P = NP, no polynomial-time algorithm solves *every* instance. Instances that arise in practice are often much easier. Several strategies can yield useful solutions:

### 1. Approximation algorithms

Accept a solution that is provably close to optimal. For example:

- **Vertex cover:** A simple algorithm that repeatedly picks an uncovered edge and adds both of its endpoints achieves a 2-approximation — it always finds a cover at most twice the size of the optimum (Chapter 22).
- **Metric TSP:** An MST-based algorithm achieves a 2-approximation when the triangle inequality holds (Chapter 22).
- **Set cover:** A greedy algorithm achieves an $O(\log n)$-approximation, where $n = |U|$ is the size of the universe (Chapter 22).

The key advantage is a **guaranteed approximation ratio** — we know how far from optimal the solution can be.

### 2. Exact algorithms for special cases

Many NP-hard problems become tractable for restricted inputs, and some can be solved exactly much faster than by brute force even when they remain hard:

- **TSP on planar graphs** remains NP-hard, but can be solved in $2^{O(\sqrt{n})}$ time, far less than the $(n-1)!$ of brute force.
- **Vertex cover** can be solved in $O(2^k (V + E))$ time, which is linear for every fixed $k$. Pick any edge: one of its endpoints must be in the cover, so try both, each time deleting the chosen vertex with its edges and decreasing $k$ by one. The search tree has depth at most $k$, hence fewer than $2^{k+1}$ nodes, each doing $O(V + E)$ work. A problem that can be solved in time $f(k)$ times a polynomial in the input size, for some parameter $k$ and some function $f$, is called **fixed-parameter tractable**.
- **2-SAT** is solvable in linear time, even though 3-SAT is NP-complete.
- **Trees and tree-like graphs.** On trees, minimum vertex cover can be computed exactly by dynamic programming in linear time (an exercise in Chapter 22 asks for this). The idea extends to graphs of bounded **tree-width**, a measure of how close a graph is to a tree, which admit polynomial-time algorithms for many NP-hard problems.

### 3. Pseudo-polynomial algorithms

Problems like subset sum and knapsack have algorithms running in $O(n \cdot W)$ time, where $W$ is a numeric parameter (the target sum or the knapsack capacity). When $W$ is small enough for $n \cdot W$ steps to be affordable, these algorithms are practical despite the problems' NP-completeness. Chapter 16 implements the knapsack algorithm; subset sum is Exercise 16.2.

### 4. Heuristics and metaheuristics

When provable guarantees are not needed, heuristic methods often find good solutions quickly:

- **Local search:** Start with a random solution and iteratively improve it by making small changes (e.g., 2-opt for TSP, which removes two edges of the tour and reconnects the two resulting paths the other way).
- **Simulated annealing:** Like local search, but occasionally accepts worse solutions to escape local optima, with the probability of acceptance decreasing over time.
- **Genetic algorithms:** Maintain a population of solutions, combine them via crossover, and apply mutation to explore the search space.
- **Branch and bound:** Systematically explore the solution space, pruning branches that provably cannot improve on the best solution found so far. Unlike the other methods in this list, it is exact: it always returns an optimal solution, and the pruning affects only how long that takes, which in the worst case is still exponential.

### 5. Randomized algorithms

Randomization can sometimes break through worst-case barriers:

- **Random sampling** can quickly find satisfying assignments for SAT instances that are not too constrained.
- **Randomized rounding** of linear programming relaxations yields good approximations for many NP-hard problems.

## Summary

This chapter introduced the theoretical framework for classifying computational problems by their inherent difficulty.

**P** contains problems solvable in polynomial time — the "efficiently solvable" problems that have been our focus throughout this book. **NP** contains problems whose yes-instances have certificates that can be verified in polynomial time, even if finding a certificate may be hard. The question of whether P = NP — whether efficient verification implies efficient solution — is the most famous open problem in theoretical Computer Science.

**NP-complete** problems, identified through polynomial-time reductions, are the hardest problems in NP: solving any one of them efficiently would solve all of them. The Cook-Levin theorem established SAT as the first NP-complete problem, and thousands more have been identified through chains of reductions — from satisfiability to graph problems (vertex cover, clique, Hamiltonian cycle), to numeric problems (subset sum, partition), to optimization problems (TSP, set cover).

| Class | Informal definition | Examples |
|-------|--------------------|---------|
| **P** | Efficiently solvable (polynomial time) | Sorting, shortest path, MST, max flow |
| **NP** | Efficiently verifiable (polynomial-time certificate for "yes") | SAT, TSP, subset sum, clique, coloring |
| **co-NP** | Efficiently verifiable "no" answers | UNSAT, primality (also in P) |
| **NP-complete** | Hardest problems in NP (every NP problem reduces to them) | 3-SAT, vertex cover, TSP, subset sum |
| **NP-hard** | At least as hard as every problem in NP (but may not be in NP) | Halting problem, TSP (optimization version) |

Relationships: $\mathbf{P} \subseteq \mathbf{NP} \cap \mathbf{co\text{-}NP} \subseteq \mathbf{NP} \cup \mathbf{co\text{-}NP}$.

Whether either of these inclusions is strict is unknown. By contrast, it is known that not every NP-hard problem is in NP: the halting problem is NP-hard but undecidable.

We implemented brute-force solvers for SUBSET SUM and the optimization version of TSP to illustrate the cost of exhaustive search:

- **Subset sum** by exhaustive enumeration of all $2^n$ subsets: $O(2^n \cdot n)$ time, $\Theta(2^n \cdot n)$ when no subset works.
- **TSP** by exhaustive enumeration of all $(n-1)!$ permutations: $\Theta(n!)$ time.

Subset sum also has a pseudo-polynomial $O(n \cdot t)$ algorithm, which is not polynomial in the input size; NP-complete problems with such algorithms are weakly NP-complete, while strongly NP-complete problems such as TSP stay hard even when all numbers are small.

When facing NP-hard problems in practice, we have several coping strategies: **approximation algorithms** with provable guarantees (Chapter 22), **exact algorithms for special cases** (e.g., fixed-parameter tractability, bounded tree-width), **pseudo-polynomial algorithms** (e.g., DP for knapsack when the capacity is small), and **heuristics** (local search, simulated annealing, genetic algorithms). The theory of NP-completeness tells us not that these problems are unsolvable, but that we should not expect a polynomial-time algorithm that works optimally on all instances — and guides us toward the right tool for each situation.

## Exercises

**Exercise 21.1.** _NP membership._ Show that the CLIQUE problem is in NP by describing a certificate and a polynomial-time verifier. What is the running time of your verifier?

**Exercise 21.2.** _Reduction practice._ Prove that INDEPENDENT SET is NP-complete by reducing from VERTEX COVER. (Hint: $S$ is an independent set in $G$ if and only if $V \setminus S$ is a vertex cover.)

**Exercise 21.3.** _Subset sum variants._ Show that PARTITION, as defined in this chapter, is NP-complete by reducing SUBSET SUM to it. (Hint: given a SUBSET SUM instance $a_1, \ldots, a_n$, $t$, construct a PARTITION instance by adding appropriate numbers, chosen so that every split of the new instance into two halves of equal sum yields a set of the original numbers that sums to $t$. Treat the case $t > a_1 + \cdots + a_n$ separately.)

**Exercise 21.4.** _Pseudo-polynomial vs polynomial._ Explain why the $O(nW)$ dynamic programming algorithm for 0/1 knapsack does not prove P = NP, even though the decision version of knapsack is NP-complete. What is the relationship between $W$ and the input size? Describe a family of knapsack instances on which the algorithm takes time exponential in the input size.

**Exercise 21.5.** _Brute-force analysis._ Suppose you have a computer that can evaluate $10^9$ TSP tours per second. How long would our brute-force solver, which evaluates $(n-1)!$ tours, take on a 20-city instance? On a 25-city instance? Express your answers in meaningful time units (seconds, years, etc.).
