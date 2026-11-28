# How to Find the Top 500 Numbers?

## Problem Description

There are 20 arrays, each containing 500 elements, and each array is already sorted. How do you find the top 500 largest numbers among these `20 * 500` numbers?

## Solution Approach

For TopK problems, the most commonly used method is heap sort (a priority queue). For this problem, assuming the arrays are sorted in descending order, you can use the following approach:

First, build a **max-heap** of size equal to the number of arrays—that is, 20—and insert the largest value from each array into the heap.

Next, pop the top element from the heap and save it into another array of size 500. Then insert the next element from the exact same array that the popped element came from into the max-heap.

Repeat the steps above until 500 elements have been popped, at which point you have found the top 500 largest numbers.

> So that after popping an element from the heap we know which array it came from—and can therefore fetch the next value from that same array—we can store an array pointer/metadata object in the heap and provide a comparison method for it.

```java
import lombok.Data;

import java.util.Arrays;
import java.util.PriorityQueue;

/**
 * @author https://github.com/yanglbme
 */
@Data
public class DataWithSource implements Comparable<DataWithSource> {
    /**
     * Value
     */
    private int value;

    /**
     * Tracks which array the value came from
     */
    private int source;

    /**
     * Tracks the index of the value within its array
     */
    private int index;

    public DataWithSource(int value, int source, int index) {
        this.value = value;
        this.source = source;
        this.index = index;
    }

    /**
     * Since PriorityQueue is implemented as a min-heap, we reverse the
     * comparison logic between two integers here to turn it into a max-heap.
     */
    @Override
    public int compareTo(DataWithSource o) {
        return Integer.compare(o.getValue(), this.value);
    }
}

class Test {
    public static int[] getTop(int[][] data) {
        int rowSize = data.length;
        int columnSize = data[0].length;

        // Create an array of size columnSize to store the results
        int[] result = new int[columnSize];

        PriorityQueue<DataWithSource> maxHeap = new PriorityQueue<>();
        for (int i = 0; i < rowSize; ++i) {
            // Put the largest element of each array into the heap
            DataWithSource d = new DataWithSource(data[i][0], i, 0);
            maxHeap.add(d);
        }

        int num = 0;
        while (num < columnSize) {
            // Pop the top element from the heap
            DataWithSource d = maxHeap.poll();
            result[num++] = d.getValue();
            if (num >= columnSize) {
                break;
            }

            d.setValue(data[d.getSource()][d.getIndex() + 1]);
            d.setIndex(d.getIndex() + 1);
            maxHeap.add(d);
        }
        return result;

    }

    public static void main(String[] args) {
        int[][] data = {
                {29, 17, 14, 2, 1},
                {19, 17, 16, 15, 6},
                {30, 25, 20, 14, 5},
        };

        int[] top = getTop(data);
        System.out.println(Arrays.toString(top)); // [30, 29, 25, 20, 19]
    }
}
```

## Summary

When solving TopK problems, why not consider using a heap?
