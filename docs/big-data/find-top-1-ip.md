# How to Find the IP Address That Visited Baidu the Most on a Given Day?

## Problem Description

Given massive log data stored in an ultra-large file that cannot be read directly into memory, extract the single IP address that visited Baidu the most times on a specific day.

## Solution Approach

This problem only cares about the IP address that visited Baidu the most on a particular day. Therefore, we can first do a single pass over the file and write all log entries related to IPs visiting Baidu on that day into a separate large file. Next, the approach is the exact same as the previous problem: roughly speaking, hash-partition the IPs first, then use a `HashMap` to count occurrences of duplicate IPs, and finally compute the IP with the highest count.

> Note: Since we only need to find the single most frequent IP here, we don't even need a heap—just a single `max` variable will do.

## Summary

1. Divide and conquer via hash modulo partitioning;
2. Use a `HashMap` to count frequencies;
3. To find the **largest** Top N elements, use a **min-heap**; to find the **smallest** Top N elements, use a **max-heap**.
