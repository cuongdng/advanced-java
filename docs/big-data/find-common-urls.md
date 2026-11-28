# How to Find Common URLs Across Massive URL Datasets?

## Problem Description

Given two files `a` and `b`, each containing 5 billion URLs where each URL takes 64B, and a memory limit of 4GB. Please find the common URLs present in both file `a` and file `b`.

## Solution Approach

### 1. Divide-and-Conquer Strategy

Each URL occupies 64B, so 5 billion URLs take up roughly 320GB of space:

> 5,000,000,000 * 64B ≈ 5GB * 64 = 320GB

Since we only have 4GB of memory, it is impossible to load all URLs into memory at once for processing. For this type of problem, we generally use a **divide-and-conquer strategy**: partition the URLs in a file into multiple smaller files based on a certain property, ensuring each small file is under 4GB so it can be loaded into memory and processed.

**Here is the approach**:

First, iterate through file `a`, compute `hash(URL) % 1000` for each URL encountered, and based on the result, store the URL into file a<sub>0</sub>, a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>999</sub>. Each small file will be around 300MB. Use the exact same method to iterate through file `b` and store its URLs into files b<sub>0</sub>, b<sub>1</sub>, b<sub>2</sub>, ..., b<sub>999</sub>. After this partitioning step, any URLs that could possibly match are guaranteed to reside in corresponding small files—that is, a<sub>0</sub> corresponds to b<sub>0</sub>, ..., a<sub>999</sub> corresponds to b<sub>999</sub>; non-corresponding small files cannot possibly share any common URLs. Next, we just need to find the common URLs within each of these 1,000 pairs of small files.

Specifically, iterate through a<sub>i</sub> (`i ∈ [0, 999]`) and insert all its URLs into a `HashSet`. Then iterate through each URL in b<sub>i</sub> and check if it exists in the `HashSet`. If it does, it is a common URL, and we can write it out to a separate result file.

### 2. Would a Trie (Prefix Tree) Work?

> Generally speaking, URLs don't vary wildly in length, and the vast majority of them share the same first several characters. In such cases, a **Trie** (prefix tree) is a very suitable data structure for storage—it reduces storage costs while improving lookup efficiency.
>
> Feedback from [@ChunelFeng](https://github.com/ChunelFeng). [#212](https://github.com/doocs/advanced-java/issues/212)

An issue was raised asking whether we could directly use a Trie. Let's do the math to see if this approach is feasible.

Background: A 4GB machine parsing 320GB of data.

First, the problem specifies a size of 64B. Counting 1 byte per character, that is 64 positions—meaning each URL consists of 64 characters (considering the extreme case). We won't go into the definition of a Trie here; see [Trie](https://doocs.github.io/leetcode/tags/#%E5%A4%9A%E7%BA%BF%E7%A8%8B).

- **Tree height**: The length of the URL determines the maximum height the tree can reach, which is up to 64 levels.

- **Number of child nodes per node**: Because these are URLs, besides letters and digits there are also characters like `%`, `/`, `:`, etc. To simplify the calculation and make it easy to follow, let's just count English letters + digits = 62 + 10 = 72. That means a node has at most 72 child nodes, taking 72B.

- **Total size of nodes**: Because the 320GB sample is sufficiently large, let's consider the worst case where the resulting tree is a full 72-ary tree of height 64. The final memory usage is `number of nodes * node size`:

  - Number of nodes: For a full tree with `N = 64` levels and branching factor `K = 72`, the node count formula (geometric series sum) is: `1 * (1 - 72^64) / (1 - 72) = (72^64 - 1) / 71`, which is roughly `71^63` nodes.

  - Node size: Each node takes 1B
    - Current character: 1B
    - Whether a value terminates at the current position: 1 bit (typical `bool` size), taking the theoretical minimum here.

So the total size is: `71^63 * 1B / 1000 ≈ 71^60 KB ≈ 71^63 GB`—an astronomical number, and that was even using minimum-size assumptions in the estimation.

---

Reading up to this point, some readers might be shocked: how did we end up with so much data? Isn't a Trie supposed to compress things?

Indeed, that worst-case calculation isn't realistic here, because 320GB of data can generate at most 320GB worth of nodes (if paths never overlap at all)—it cannot form the full K-ary tree discussed above; it only fills a tiny fraction of it. Even so, for a single machine, that much data still cannot be parsed in memory, and the approach lacks scalability and stability. Relying purely on a Trie depends too heavily on data distribution: if most of your URLs are identical and compression is very high, a single 4GB machine *might* be able to parse 320GB, but for the scenario the interviewer actually wants to hear about, that probability is far too small. Therefore, we still have to fall back on divide-and-conquer to bring memory usage down.

We can optimize on top of Approach 1: the previous method used a `HashSet` for deduplication/lookup. Hashing is faster than traversing a Trie, whereas a Trie reduces memory footprint.

So in an interview, you can mention the Trie approach as well: in this scenario, parsing 320GB of offline data is not time-sensitive, so we can trade speed for space.

- Approach 1 mentioned that a single partition file is 300MB+. Using a Trie can compress that 300MB+ down to, say, 200MB+. Considering machine utilization, in scenarios with plenty of CPU cores you can introduce concurrency—since you saved about 1/3 of the memory, the freed space can be used to load more files concurrently and boost processing speed.

- If CPU is limited (e.g., single-core), you can consider increasing the size of the split files—reducing the original 1,000 files to 200 files, i.e., multiplying each file size by 5. Previously each was 300MB; now `300 * 5 = 1.5GB`. On a 4GB machine this fills up memory nicely, reduces disk I/O operations, and reduces kernel-space to user-space copies (you can also drop a quick mention of DMA here!).

## Summary

### Divide-and-Conquer Strategy

1. Divide and conquer via hash modulo partitioning;
2. Use a `HashSet` to process each sub-file.

### Trie (Prefix Tree)

1. Leverage common string prefixes to trade speed for lower memory consumption.
