# How to Find Non-Repeating Integers in Massive Data?

## Problem Description

Find the non-repeating integers among 250 million integers. Note: Memory is insufficient to hold all 250 million integers.

## Solution Approach

### Method 1: Divide and Conquer

Similar to the previous problems, first partition the 250 million numbers into multiple small files, use a `HashSet`/`HashMap` to find the non-repeating integers in each small file, and then merge the sub-results to get the final answer.

### Method 2: Bitmap

A **bitmap** uses one or more bits to mark the state/value corresponding to an element, where the element itself serves as the key/index. Using bits as the storage unit can dramatically save memory space.

A bitmap uses a bit array to represent whether certain elements exist. It can be used for fast lookups, deduplication, sorting, and more. Not quite clear yet? Let me give you a quick example.

Suppose we want to sort the 5 elements `(6, 4, 2, 1, 5)` within the range `[0, 7]`. We can use a bitmap. The range `0~7` has 8 numbers in total, so we only need 8 bits—that is, 1 byte. First, initialize every bit to 0:

```
0 0 0 0 0 0 0 0
```

Then iterate over the 5 elements. First we encounter `6`, so we set the bit at index `6` from `0` to `1`; next we encounter `4`, so we set the bit at index `4` from `0` to `1`:

```
0 0 0 0 1 0 1 0
```

Continuing through all elements, once the traversal finishes, the bit array looks like this:

```
0 1 1 0 1 1 1 0
```

Every bit set to `1` has an index that represents one of the numbers:

```python
for i in range(8):
    if bits[i] == 1:
        print(i)
```

Just like that, we've already achieved sorting!

For integer-related algorithmic problems, the **bitmap** is an extremely practical technique. Assuming an `int` takes 4B (32 bits), the total number of distinct integers we can represent is 2<sup>32</sup>.

**Now, for this specific problem**, we use 2 bits to represent the state of each number:

-   `00` indicates the number has never appeared;
-   `01` indicates the number has appeared once (which are the non-repeating integers the problem asks for);
-   `10` indicates the number has appeared multiple times.

Then for all 2<sup>32</sup> integers, the total memory required is `2^32 * 2 bits = 1GB`. Therefore, when available memory exceeds 1GB, the bitmap approach can be used. Assuming memory satisfies the bitmap requirement, proceed as follows:

Iterate through all 250 million integers and check the corresponding 2-bit slot in the bitmap: if it is `00`, change it to `01`; if it is `01`, change it to `10`; if it is `10`, leave it unchanged. After the traversal finishes, scan the bitmap and output all integers whose corresponding state is `01`.

Of course, the problem specifically states: **memory is insufficient to hold all 250 million integers**. The memory size of 250 million integers is `2.5e8/1024/1024/1024 * 4 = 3.72GB` (Wait—the raw 32-bit storage for 1 billion would be 3.72GB, and 250 million takes ~0.93GB, or under strict RAM constraints if memory is > 1GB), so whenever available memory is greater than 1GB, this can be solved cleanly via the bitmap approach.

## Summary

For **problems checking whether numbers are duplicated**, a bitmap is a very efficient method—provided, of course, that available memory meets the storage space required by the bitmap.
