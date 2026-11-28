# How to Find the Median Among 500 Million Numbers?

## Problem Description

Find the median among 500 million numbers. After sorting the data, the number sitting right in the middle is the median. When the sample size `N` is odd, the median is the `(N + 1) / 2`-th number; when the sample size `N` is even, the median is the average of the `N / 2`-th number and the `(N / 2) + 1`-th number.

## Solution Approach

If there were no memory limit for this problem, we could read all numbers into memory, sort them, and find the median. However, even the best general comparison-based sorting algorithms have a time complexity of `O(N log N)`. Here, we will use other approaches.

### Method 1: Dual-Heap Approach

Maintain two heaps: one max-heap and one min-heap. The largest number in the max-heap must be **less than or equal to** the smallest number in the min-heap, and the size difference between the two heaps must never exceed 1.

Once both heaps are built: if the total number of elements is **even**, **the median is the average of the two heap tops**. If the total number of elements is **odd**, **the median is at the top of whichever heap has more elements**.

```java
class MedianFinder {

    private PriorityQueue<Integer> maxHeap;
    private PriorityQueue<Integer> minHeap;

    /** initialize your data structure here. */
    public MedianFinder() {
        maxHeap = new PriorityQueue<>(Comparator.reverseOrder());
        minHeap = new PriorityQueue<>(Integer::compareTo);
    }

    public void addNum(int num) {
        if (maxHeap.isEmpty() || maxHeap.peek() > num) {
            maxHeap.offer(num);
        } else {
            minHeap.offer(num);
        }

        int size1 = maxHeap.size();
        int size2 = minHeap.size();
        if (size1 - size2 > 1) {
            minHeap.offer(maxHeap.poll());
        } else if (size2 - size1 > 1) {
            maxHeap.offer(minHeap.poll());
        }
    }

    public double findMedian() {
        int size1 = maxHeap.size();
        int size2 = minHeap.size();

        return size1 == size2
            ? (maxHeap.peek() + minHeap.peek()) * 1.0 / 2
            : (size1 > size2 ? maxHeap.peek() : minHeap.peek());
    }
}
```

> See [LeetCode No.295](https://leetcode.com/problems/find-median-from-data-stream/)

This approach requires loading all data into memory. When the data volume is huge, that stops working, so this method is **suitable for smaller datasets**. For 500 million numbers, each taking 4B, you need 2GB of memory in total. If available memory is less than 2GB, you can't use this method—let's look at another approach below.

### Method 2: Divide and Conquer

The idea behind divide and conquer is to gradually break a large problem down into smaller-scale problems to solve.

For this problem, sequentially read the 500 million numbers. For each number `num` read, if the highest bit (MSB) of its binary representation is `1`, write it to file `f1`; otherwise, write it to file `f0`. Through this step, we partition the 500 million numbers into two parts, and every number in `f0` is greater than every number in `f1` (since the highest bit is the sign bit for signed integers).

After partitioning, it is very easy to know whether the median lies in `f0` or `f1`. Suppose `f1` contains 100 million numbers; then the median must lie in `f0`, and specifically it is the average of the 150-millionth smallest number in `f0` and the number immediately following it.

> **Tip**: The median of 500 million numbers is the average of the 250-millionth number and the adjacent number to its right. If `f1` has 100 million numbers, then the median is the average of the two numbers starting from the 150-millionth number in `f0`.

For `f0`, we can continue splitting the file in two using the second-highest binary bit, and keep partitioning bit by bit like this until the resulting partition file is small enough to be loaded into memory. Once loaded into memory, simply sort it and find the median.

> **Note**: When the total number of elements is even, if after partitioning the two files happen to have the exact same count of numbers, then the median is the average of the maximum value in the smaller-numbers file and the minimum value in the larger-numbers file.

## Summary

Divide and conquer is awesome!
