# Common Playbook for TopK Problems in Massive Data Processing

Dealing with massive data frequently involves TopK problems. When designing data structures and algorithms, the primary things to consider are how well a given algorithm (and its data structures) fits the scenario (such as data scale and data types) and what the core bottleneck of the current problem is (e.g., reducing time complexity vs. reducing space complexity).

First, let's look at a few common examples of TopK problems:

1. Given 100 `int` numbers, find the 10 largest;
2. Given 1 billion `int` numbers, find the 10 largest (these 10 numbers can be unsorted);
3. Given 1 billion `int` numbers, find the 10 largest (these 10 numbers must be sorted in order);
4. Given 1 billion non-repeating `int` numbers, find the 10 largest;
5. Given 10 arrays, each with 100 million `int` numbers, find the 10 largest;
6. Given 1 billion `string`-type numbers, find the 10 largest (only needs to be queried once);
7. Given 1 billion `string`-type numbers, find the `k` largest (needs to be queried repeatedly, where `k` is an arbitrary number).

These problems look quite similar on the surface, yet the ways to solve them vary wildly. One careless choice and the TopK problem can easily become your system's bottleneck. Still, don't worry too much—below I'll summarize several common solution patterns. When you encounter a problem, as long as you internalize these foundational ideas and mix and match them, you'll be able to adapt on the fly to whatever comes your way.
<br>

## 1. Heap Sort

Here we're talking about heap sort, not quicksort or Shell sort. Even though the theoretical time complexity is `O(n log n)`, using a heap for TopK has a major advantage: you can maintain a **min-heap** containing only `k` numbers (make sure you think clearly about *why* it's a min-heap!). Whenever a newly read number is larger than the top of the heap, you evict the heap's root and insert the new number.

In C++, a heap in the STL is `priority_queue` (not `set`).

```cpp
int main() {
    const int topK = 3;
    vector<int> vec = {4,1,5,8,7,2,3,0,6,9};
    priority_queue<int, vector<int>, greater<>> pq;    // min-heap
    for (const auto& x : vec) {
        pq.push(x);
        if (pq.size() > topK) {
            // If size exceeds topK, pop the top (smallest) element
            pq.pop();
        }
    }

    while (!pq.empty()) {
        cout << pq.top() << endl;    // Outputs 7, 8, 9 in order
        pq.pop();
    }

    return 0;
}
```

> Java likewise provides the `PriorityQueue` data structure.

## 2. Quicksort-Like Approach (Quickselect)

Everyone knows quicksort. For TopK problems, we can tweak quicksort so that it only recurses on part of the data. For example, to find the 10 largest among 100 numbers, if the pivot lands at index 80 after the first partition pass, then we only need to look for the 10 largest among the remaining 20 numbers to its right.

The advantage of doing this is that the theoretical optimal/average time complexity can reach `O(n)`, though the worst-case time complexity is still `O(n log n)` (or `O(n^2)` in adversarial cases; the original notes `O(n log n)`). One thing to clarify: the `k` largest numbers found this way are **not** sorted relative to each other.

```cpp
int partition(vector<int>& arr, int begin, int end) {
    int left = begin;
    int right = end;
    int povit = arr[begin];

    while (left < right) {
        while (left < right && arr[right] >= povit) {right--;}
        while (left < right && arr[left] <= povit) {left++;}
        if (left < right) {swap(arr[left], arr[right]);}
    }

    swap(arr[begin], arr[left]);
    return left;
}

void partSort(vector<int>& arr, int begin, int end, int target) {
    if (begin >= end) {
        return;
    }

    int povit = partition(arr, begin, end);
    if (target < povit) {
        partSort(arr, begin, povit - 1, target);
    } else if (target > povit) {
        partSort(arr, povit + 1, end, target);
    }
}

vector<int> getMaxNumbers(vector<int>& arr, int k) {
    int size = (int)arr.size();
    // Convert finding the largest k numbers into finding the smallest size - k numbers
    int target = size - k;
    partSort(arr, 0, size - 1, target);
    vector<int> ret(arr.end() - k, arr.end());
    return ret;
}

int main() {
    vector<int> vec = {4,1,5,8,7,2,3,0,6,9};
    auto ret = getMaxNumbers(vec, 3);

    for (auto x : ret) {
        cout << x << endl;    // Outputs 7, 8, 9 (unordered in theory)
    }

    return 0;
}
```

<br>

## 3. Using a Bitmap

Sometimes TopK problems involve so much data that it can't all fit into memory. In those situations, you can consider storing the data in a **bitmap** to make querying easy.

For instance, given 10 `int` values: `[13, 12, 11, 1, 2, 3, 4, 5, 6, 7]`. Each `int` takes 4 bytes, so this array takes 40 bytes. Now put them into a boolean bitmap of length 16, and you get `[0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0]`. While cutting space usage down to just 4 bytes (or 2 bytes for 16 bits), you can also effortlessly see that the 3 largest numbers are `11`, `12`, and `13`.

Worth noting: combining a bitmap with a skip list (or run-length encoding) often works wonders. For example, the data above could also be recorded as: starting at bit 1, there are 7 consecutive `1`s; starting at bit 11, there are 3 consecutive `1`s. That drives space complexity down even further.

The advantage of this approach is, of course, reduced space complexity. Keep in mind, however, that bitmaps are best suited for **non-repeating** data within a **bounded range** (for example, all numbers between 0 and 1 billion). If there are duplicate values, consider combining it with a hash table or similar structure.
<br>

## 4. Using Hashing

If you encounter a problem asking to compare/query the magnitude of `string`-type numbers, you can consider a hashing/bucketing approach.

For example, given 10 string numbers `["1001", "23", "1002", "3003", "2001", "1111", "65", "834", "5", "987"]`, find the 3 largest. First, hash/bucket by string length: we find the maximum length is 4, and there are 5 strings of length 4. Next, bucket by the most significant digit: we find 1 string starting with `"3"`, 1 starting with `"2"`, and 3 starting with `"1"`. Next, by designing another hash/bucketing step or looping through the 3 strings starting with `"1"` to pick the largest one, we find the top 3 largest values.

This method is well suited for querying URLs or phone numbers. Its downside is that if you need to query repeatedly, you have to recompute hashes multiple times and design multiple hash functions based on the actual data.
<br>

## 5. Trie (Prefix Tree)

We won't rehash the exact structure and lookup mechanics of a Trie here—a quick search will turn up plenty of material. Here we'll focus on its pros and cons.

![](../../big-data/images/topk-trie.png)

The core idea of a Trie is to build index information upfront so that you can perform repeated queries later, while also making subsequent insertions and deletions convenient. It is well suited for scenarios requiring **repeated queries**.

For instance, if you need to repeatedly query the `k` lexicographically largest URLs (e.g., `z > y > ... > b > a`), storing the data in a Trie is an ideal fit: it both reduces space complexity and speeds up query efficiency.
<br>

## 6. Hybrid Queries

The methods above are all relatively standalone techniques. In real-world work, however, most problems you'll run into are **hybrid problems**, which require you to master these building blocks and combine them flexibly.

Let me give you an example: our distributed service runs on 10 different machines. The service deployed on each machine receives 10,000 requests, and each machine records the latency of those 10,000 requests (as `int` values). Find the top 50 highest-latency requests, sorted from highest to lowest, out of all `10 * 10,000` requests. Look at that problem—very realistic, right? Let's try combining the methods introduced above to solve it.

### Approach 1

First, run Quickselect on the 10,000 entries on each machine to find the Top 50 latencies per machine. At this point, those 50 entries on a single machine are unsorted.

Then, gather the 50 entries from all 10 machines together (`500` entries in total) and run Quickselect again to find the 50 largest (which are still unsorted at this point).

Finally, run quicksort on those 50 entries to obtain the final sorted result.

### Approach 2

First, use heap sort on each of the 10 machines to find each machine's top 50 highest-latency entries, which are already sorted from largest to smallest.

Then, we take the top 5 highest-latency entries from each of the 10 machines in turn and place them into a min-heap.

Specifically, iterate down each of the 10 machines' sorted lists starting from the 6th entry: if a value is larger than the top of the min-heap, pop the heap top, insert this value, and continue comparing with the next entry; if a value is smaller than the top of the heap, break out of the current loop (since the rest of that machine's list is even smaller) and do the same on the next machine.

I presented two approaches above not to argue which one is better or has lower time complexity, but to show that the same problem can be solved in multiple different ways—and as data volume grows, you may need even more creative combinations. In this domain, **the data dictates the data structure, and the data structure dictates the algorithm**.

**There is no single "best" method—only engineers who never stop searching for better ones. What fits best *is* the best.**

Keep at it—you can come up with an even better solution!
