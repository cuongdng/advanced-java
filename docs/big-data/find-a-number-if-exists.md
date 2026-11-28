# How to Check If a Number Exists in Massive Data?

## Problem Description

Given 4 billion non-repeating, unsorted `unsigned int` integers, and given a target number, how can you quickly determine whether that number is among the 4 billion integers?

## Solution Approach

### Method 1: Divide and Conquer

This can still be solved using divide and conquer. The approach is similar to the previous problems, so we won't repeat it here.

### Method 2: Bitmap

Since the range of an `unsigned int` is `[0, 1 << 32)`, we use `1 << 32 = 4,294,967,296` bits to represent each number. All bits are initialized to 0, requiring a total of `4,294,967,296 bits ≈ 512MB` of memory.

We read the 4 billion integers and set their corresponding bits to 1. Next, we read the query number and check whether its corresponding bit is 1: if it is 1, it exists; if it is 0, it does not exist.

## Summary

For **problems checking whether a number exists or whether numbers are duplicated**, the bitmap method is a very efficient approach.
