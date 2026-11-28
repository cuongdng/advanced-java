# How to Sort Queries by Frequency?

## Problem Description

There are 10 files, each 1GB in size, and each line in every file stores a user query. Queries across and within each file may be duplicated. Sort all queries by their frequency.

## Solution Approach

If the duplication rate of the queries is relatively high, you can consider reading all queries into memory at once for processing; if the duplication rate is not high, available memory will not be enough to hold all queries, in which case you need to use divide and conquer or other approaches.

### Method 1: HashMap

If the query duplication rate is high, it means the total number of distinct queries is relatively small, so you can load all queries into an in-memory `HashMap`. Once counted, you can simply sort them by their occurrence count.

### Method 2: Divide and Conquer

With divide and conquer, the scale of the split needs to be determined based on the data volume and available memory. For this problem, you can sequentially iterate through the queries in all 10 files and partition them into 10 smaller files using a hash function `hash(query) % 10`. Then, for each small file, use a `HashMap` to count the occurrence frequency of each query, sort by frequency, and write the results out to a separate file.

Next, sort all queries across all files by frequency—here you can use **merge sort** (since all queries cannot fit into memory at once, you need to use **external sorting**).

## Summary

-   If memory is sufficient, load directly into memory and sort;
-   If memory is insufficient, first partition into small files, sort each small file, and then merge them using external sorting.
