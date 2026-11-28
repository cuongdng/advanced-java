# How to Find the Hottest Search Queries?

## Problem Description

A search engine logs every search query string entered by users into log files. Each query string is at most 255 bytes long.

Suppose there are currently 10 million records (these query strings have a relatively high duplication rate—although the total count is 10 million, after deduplication there are no more than 3 million unique queries). Count the top 10 hottest query strings using no more than 1GB of memory. (The more times a query string is repeated, the more users searched for it, and thus the hotter it is.)

## Solution Approach

Each query string has a maximum length of 255B, so 10 million strings would take around 2.55GB of memory. Therefore, we cannot load all strings into memory for processing at once.

### Method 1: Divide and Conquer

Divide and conquer is still a very practical method.

Partition the logs into multiple small files so that the strings in any single small file can be loaded directly into memory for processing. Then find the top 10 most frequent strings in each file. Finally, use a min-heap to aggregate and find the top 10 most frequent strings across all files.

This method works, though it's not the best here. Below are other approaches.

### Method 2: HashMap

Although the total number of strings is large, there are no more than 3 million distinct queries after deduplication. Therefore, we can store all distinct strings and their occurrence counts in a `HashMap`, which takes roughly `3,000,000 * (255 + 4) ≈ 777MB` (where 4 represents the 4 bytes occupied by an integer count). As you can see, 1GB of memory is more than enough.

**Here is the approach**:

First, iterate through all strings. If a string is not in the map, insert it into the map with value `1`; if it is already in the map, increment its corresponding value by `1`. The time complexity of this step is `O(N)`.

Next, iterate through the map and build a min-heap of 10 elements. If the occurrence count of the current string is greater than that of the string at the top of the heap, replace the root and heapify back into a min-heap.

After the traversal finishes, the 10 strings in the heap are the most frequent query strings. The time complexity of this step is `O(N log 10)`.

### Method 3: Trie (Prefix Tree)

Method 2 uses a `HashMap` to count occurrences. When these strings share a large number of common prefixes, you can consider using a **Trie** (prefix tree) to count string frequencies—each node stores the occurrence count of the string ending there, with `0` indicating it has not appeared.

**Here is the approach**:

While iterating through the strings, search for each string in the Trie. If found, increment the count stored in that node by 1; otherwise, construct new nodes for the string and set the occurrence count at the leaf node to 1.

Finally, still use a min-heap to sort/select the strings by their occurrence counts.

## Summary

A Trie (prefix tree) is frequently used to count string occurrences. Another major use case for it is string lookup, checking for duplicate strings, and so on.
