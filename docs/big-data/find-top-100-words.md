# How to Find High-Frequency Words in Massive Data?

## Problem Description

There is a 1GB file where each line contains a single word, and each word is at most 16B in size. With a memory limit of 1MB, return the top 100 most frequent words (Top 100).

## Solution Approach

Because of the memory limit, we still cannot read all words from the large file into memory at once. Therefore, we can again use a **divide-and-conquer strategy**: split the large file into multiple small files, making sure each small file is smaller than 1MB so it can be read directly into memory for processing.

**Here is the approach**:

First, iterate through the large file. For each word `x`, compute `hash(x) % 5000`, and place words whose hash modulo is `i` into file a<sub>i</sub>. Once the traversal finishes, we end up with 5,000 small files, each around 200KB in size. If any individual small file still exceeds 1MB, simply apply the same method to split it further.

Next, count the top 100 most frequent words in each small file. The simplest way is to use a `HashMap`, where the key is the word and the value is the frequency of that word. Specifically, for each word `x` encountered: if it is not in the map, execute `map.put(x, 1)`; if it already exists, execute `map.put(x, map.get(x) + 1)` to increment its frequency by 1.

Now we have counted word frequencies in each small file. Next, we can find the top 100 most frequent words across all words by maintaining a **min-heap**. Specifically, iterate through each small file one by one and maintain a **min-heap** of size 100. If the occurrence count of a word we encounter is greater than the occurrence count of the word at the top of the heap, replace the heap's root with the new word and heapify back into a **min-heap**. Once all files have been processed, the words remaining in the min-heap are the top 100 most frequent words.

## Summary

1. Divide and conquer via hash modulo partitioning;
2. Use a `HashMap` to count frequencies;
3. To find the **largest** Top N elements, use a **min-heap**; to find the **smallest** Top N elements, use a **max-heap**.
