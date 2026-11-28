# How to Count the Number of Distinct Phone Numbers?

## Problem Description

Given a file containing phone numbers, where each phone number has 8 digits, count how many distinct phone numbers there are.

## Solution Approach

At its core, this problem is still about handling **data duplication**—for this type of problem, you should generally think of the **bitmap** approach first.

For this problem, an 8-digit phone number can represent 10<sup>8</sup> possible numbers, i.e., 100 million numbers. If we represent each number with 1 bit, we need 100 million bits in total, which takes roughly 12MB of memory.

**Here is the approach**:

Allocate a bitmap array of length 100 million and initialize all bits to 0. Then iterate over all phone numbers and set the corresponding position in the bitmap to 1. Once the traversal is complete, a bit equal to 1 means that phone number exists in the file; otherwise it does not. The total count of bits set to 1 is the number of distinct phone numbers.

## Summary

When solving data deduplication problems, remember to consider the bitmap approach.
