require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const Topic = require('../models/Topic');
const Problem = require('../models/Problem');
const User = require('../models/User');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/dsa_sheet';

const topics = [
  { name: 'Arrays', slug: 'arrays', description: 'Master array manipulation, searching, and sorting techniques', icon: '📊', order: 1 },
  { name: 'Strings', slug: 'strings', description: 'String manipulation, pattern matching, and parsing techniques', icon: '🔤', order: 2 },
  { name: 'Linked Lists', slug: 'linked-lists', description: 'Singly, doubly linked lists, and common operations', icon: '🔗', order: 3 },
  { name: 'Stacks & Queues', slug: 'stacks-queues', description: 'Stack and queue data structures with real-world applications', icon: '📚', order: 4 },
  { name: 'Binary Trees', slug: 'binary-trees', description: 'Tree traversals, BST operations, and tree problems', icon: '🌳', order: 5 },
  { name: 'Binary Search', slug: 'binary-search', description: 'Binary search and its applications on arrays and search spaces', icon: '🔍', order: 6 },
  { name: 'Recursion & Backtracking', slug: 'recursion-backtracking', description: 'Recursive thinking, memoization, and backtracking strategies', icon: '🔄', order: 7 },
  { name: 'Dynamic Programming', slug: 'dynamic-programming', description: '1D, 2D DP, memoization, and tabulation patterns', icon: '⚡', order: 8 },
  { name: 'Graphs', slug: 'graphs', description: 'BFS, DFS, shortest paths, and advanced graph algorithms', icon: '🕸️', order: 9 },
  { name: 'Heaps & Priority Queue', slug: 'heaps', description: 'Min/Max heaps and k-th element patterns', icon: '🏔️', order: 10 },
];

const problemsData = {
  arrays: [
    { title: 'Two Sum', slug: 'two-sum', subtopic: 'Hashing', difficulty: 'Easy', description: 'Find two numbers that add up to target', resources: { youtube: 'https://www.youtube.com/watch?v=KLlXCFG5TnA', leetcode: 'https://leetcode.com/problems/two-sum/', article: 'https://www.geeksforgeeks.org/given-an-array-a-and-a-number-x-check-for-pair-in-a-with-sum-as-x/' }, tags: ['hash-map', 'array'], order: 1 },
    { title: 'Best Time to Buy and Sell Stock', slug: 'best-time-buy-sell-stock', subtopic: 'Sliding Window', difficulty: 'Easy', description: 'Maximize profit from stock prices', resources: { youtube: 'https://www.youtube.com/watch?v=1pkOgXD63yU', leetcode: 'https://leetcode.com/problems/best-time-to-buy-and-sell-stock/', article: 'https://www.geeksforgeeks.org/stock-buy-sell/' }, tags: ['greedy', 'array'], order: 2 },
    { title: 'Contains Duplicate', slug: 'contains-duplicate', subtopic: 'Hashing', difficulty: 'Easy', description: 'Check if array contains any duplicate', resources: { youtube: 'https://www.youtube.com/watch?v=3OamzN90kPg', leetcode: 'https://leetcode.com/problems/contains-duplicate/', article: 'https://www.geeksforgeeks.org/check-if-a-given-array-contains-duplicate-elements-within-k-distance-from-each-other/' }, tags: ['hash-set', 'array'], order: 3 },
    { title: 'Product of Array Except Self', slug: 'product-array-except-self', subtopic: 'Prefix Sum', difficulty: 'Medium', description: 'Compute product of all elements except self without division', resources: { youtube: 'https://www.youtube.com/watch?v=bNvIQI2wAjk', leetcode: 'https://leetcode.com/problems/product-of-array-except-self/', article: 'https://www.geeksforgeeks.org/a-product-array-puzzle/' }, tags: ['prefix-sum', 'array'], order: 4 },
    { title: 'Maximum Subarray (Kadane\'s)', slug: 'maximum-subarray', subtopic: 'Kadane\'s Algorithm', difficulty: 'Medium', description: 'Find subarray with the largest sum', resources: { youtube: 'https://www.youtube.com/watch?v=5WZl3MMT0Eg', leetcode: 'https://leetcode.com/problems/maximum-subarray/', article: 'https://www.geeksforgeeks.org/largest-sum-contiguous-subarray/' }, tags: ['dp', 'array', 'divide-and-conquer'], order: 5 },
    { title: 'Maximum Product Subarray', slug: 'maximum-product-subarray', subtopic: 'Dynamic Programming', difficulty: 'Medium', description: 'Find subarray with the largest product', resources: { youtube: 'https://www.youtube.com/watch?v=lXVy6YWFcRM', leetcode: 'https://leetcode.com/problems/maximum-product-subarray/', article: 'https://www.geeksforgeeks.org/maximum-product-subarray/' }, tags: ['dp', 'array'], order: 6 },
    { title: 'Find Minimum in Rotated Sorted Array', slug: 'min-rotated-sorted-array', subtopic: 'Binary Search', difficulty: 'Medium', description: 'Find the minimum element in a rotated sorted array', resources: { youtube: 'https://www.youtube.com/watch?v=nIVW4P8b1VA', leetcode: 'https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/', article: 'https://www.geeksforgeeks.org/find-minimum-element-in-a-sorted-and-rotated-array/' }, tags: ['binary-search', 'array'], order: 7 },
    { title: 'Trapping Rain Water', slug: 'trapping-rain-water', subtopic: 'Two Pointers', difficulty: 'Hard', description: 'Calculate total water trapped between heights', resources: { youtube: 'https://www.youtube.com/watch?v=ZI2z5pq0TqA', leetcode: 'https://leetcode.com/problems/trapping-rain-water/', article: 'https://www.geeksforgeeks.org/trapping-rain-water/' }, tags: ['two-pointers', 'stack', 'array'], order: 8 },
    { title: 'Container With Most Water', slug: 'container-with-most-water', subtopic: 'Two Pointers', difficulty: 'Medium', description: 'Find two lines that form a container holding the most water', resources: { youtube: 'https://www.youtube.com/watch?v=UuiTKBwPgAo', leetcode: 'https://leetcode.com/problems/container-with-most-water/', article: 'https://www.geeksforgeeks.org/container-with-most-water/' }, tags: ['two-pointers', 'greedy'], order: 9 },
    { title: '3Sum', slug: 'three-sum', subtopic: 'Two Pointers', difficulty: 'Medium', description: 'Find all unique triplets that sum to zero', resources: { youtube: 'https://www.youtube.com/watch?v=jzZsG8n2R9A', leetcode: 'https://leetcode.com/problems/3sum/', article: 'https://www.geeksforgeeks.org/find-a-triplet-that-sum-to-a-given-value/' }, tags: ['two-pointers', 'sorting'], order: 10 },
  ],
  strings: [
    { title: 'Valid Anagram', slug: 'valid-anagram', subtopic: 'Frequency Count', difficulty: 'Easy', description: 'Check if two strings are anagrams', resources: { youtube: 'https://www.youtube.com/watch?v=9UtInBqnCgA', leetcode: 'https://leetcode.com/problems/valid-anagram/', article: 'https://www.geeksforgeeks.org/check-whether-two-strings-are-anagram-of-each-other/' }, tags: ['hash-map', 'sorting'], order: 1 },
    { title: 'Valid Palindrome', slug: 'valid-palindrome', subtopic: 'Two Pointers', difficulty: 'Easy', description: 'Check if a string is a palindrome (alphanumeric only)', resources: { youtube: 'https://www.youtube.com/watch?v=jJXJ16kPFWg', leetcode: 'https://leetcode.com/problems/valid-palindrome/', article: 'https://www.geeksforgeeks.org/check-if-a-string-is-palindrome/' }, tags: ['two-pointers', 'string'], order: 2 },
    { title: 'Longest Substring Without Repeating Characters', slug: 'longest-substring-no-repeat', subtopic: 'Sliding Window', difficulty: 'Medium', description: 'Find length of longest substring without duplicates', resources: { youtube: 'https://www.youtube.com/watch?v=wiGpQwVHdE0', leetcode: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/', article: 'https://www.geeksforgeeks.org/length-of-the-longest-substring-without-repeating-characters/' }, tags: ['sliding-window', 'hash-map'], order: 3 },
    { title: 'Group Anagrams', slug: 'group-anagrams', subtopic: 'Hashing', difficulty: 'Medium', description: 'Group strings that are anagrams of each other', resources: { youtube: 'https://www.youtube.com/watch?v=vzdNOK2oB2E', leetcode: 'https://leetcode.com/problems/group-anagrams/', article: 'https://www.geeksforgeeks.org/given-a-sequence-of-words-print-all-anagrams-together/' }, tags: ['hash-map', 'sorting', 'string'], order: 4 },
    { title: 'Longest Palindromic Substring', slug: 'longest-palindromic-substring', subtopic: 'Expand Around Center', difficulty: 'Medium', description: 'Find the longest palindromic substring', resources: { youtube: 'https://www.youtube.com/watch?v=XYQecbcd6_c', leetcode: 'https://leetcode.com/problems/longest-palindromic-substring/', article: 'https://www.geeksforgeeks.org/longest-palindrome-substring-set-1/' }, tags: ['dp', 'string', 'two-pointers'], order: 5 },
    { title: 'Minimum Window Substring', slug: 'minimum-window-substring', subtopic: 'Sliding Window', difficulty: 'Hard', description: 'Find smallest window containing all characters of T', resources: { youtube: 'https://www.youtube.com/watch?v=jSto0O4AJbM', leetcode: 'https://leetcode.com/problems/minimum-window-substring/', article: 'https://www.geeksforgeeks.org/find-the-smallest-window-in-a-string-containing-all-characters-of-another-string/' }, tags: ['sliding-window', 'hash-map', 'string'], order: 6 },
    { title: 'Encode and Decode Strings', slug: 'encode-decode-strings', subtopic: 'Design', difficulty: 'Medium', description: 'Design an algorithm to encode/decode a list of strings', resources: { youtube: 'https://www.youtube.com/watch?v=B1k_sxOSgv8', leetcode: 'https://leetcode.com/problems/encode-and-decode-strings/', article: 'https://www.geeksforgeeks.org/encode-string-with-count-contiguous-duplicates/' }, tags: ['design', 'string'], order: 7 },
  ],
  'linked-lists': [
    { title: 'Reverse a Linked List', slug: 'reverse-linked-list', subtopic: 'Iteration & Recursion', difficulty: 'Easy', description: 'Reverse a singly linked list', resources: { youtube: 'https://www.youtube.com/watch?v=G0_I-ZF0S38', leetcode: 'https://leetcode.com/problems/reverse-linked-list/', article: 'https://www.geeksforgeeks.org/reverse-a-linked-list/' }, tags: ['linked-list', 'recursion'], order: 1 },
    { title: 'Merge Two Sorted Lists', slug: 'merge-two-sorted-lists', subtopic: 'Two Pointers', difficulty: 'Easy', description: 'Merge two sorted linked lists into one', resources: { youtube: 'https://www.youtube.com/watch?v=XIdigk956u0', leetcode: 'https://leetcode.com/problems/merge-two-sorted-lists/', article: 'https://www.geeksforgeeks.org/merge-two-sorted-linked-lists/' }, tags: ['linked-list', 'recursion'], order: 2 },
    { title: 'Linked List Cycle', slug: 'linked-list-cycle', subtopic: 'Floyd\'s Algorithm', difficulty: 'Easy', description: 'Detect if a linked list has a cycle', resources: { youtube: 'https://www.youtube.com/watch?v=gBTe7lFR3vc', leetcode: 'https://leetcode.com/problems/linked-list-cycle/', article: 'https://www.geeksforgeeks.org/detect-loop-in-a-linked-list/' }, tags: ['fast-slow-pointer', 'linked-list'], order: 3 },
    { title: 'Reorder List', slug: 'reorder-list', subtopic: 'Middle + Reverse + Merge', difficulty: 'Medium', description: 'Reorder list to L0→Ln→L1→Ln-1→...', resources: { youtube: 'https://www.youtube.com/watch?v=S5bfdUTrKLM', leetcode: 'https://leetcode.com/problems/reorder-list/', article: 'https://www.geeksforgeeks.org/reorder-a-list-in-place/' }, tags: ['linked-list', 'two-pointers'], order: 4 },
    { title: 'Remove Nth Node From End', slug: 'remove-nth-from-end', subtopic: 'Two Pointers', difficulty: 'Medium', description: 'Remove the nth node from end of list', resources: { youtube: 'https://www.youtube.com/watch?v=XVuQxVej6y8', leetcode: 'https://leetcode.com/problems/remove-nth-node-from-end-of-list/', article: 'https://www.geeksforgeeks.org/remove-nth-node-from-end-of-list/' }, tags: ['linked-list', 'two-pointers'], order: 5 },
    { title: 'Merge K Sorted Lists', slug: 'merge-k-sorted-lists', subtopic: 'Heap / Divide & Conquer', difficulty: 'Hard', description: 'Merge k sorted linked lists into one', resources: { youtube: 'https://www.youtube.com/watch?v=q5a5OiGbT6Q', leetcode: 'https://leetcode.com/problems/merge-k-sorted-lists/', article: 'https://www.geeksforgeeks.org/merge-k-sorted-linked-lists/' }, tags: ['heap', 'divide-conquer', 'linked-list'], order: 6 },
  ],
  'stacks-queues': [
    { title: 'Valid Parentheses', slug: 'valid-parentheses', subtopic: 'Stack', difficulty: 'Easy', description: 'Check if brackets are valid and properly closed', resources: { youtube: 'https://www.youtube.com/watch?v=WTzjTskDFMg', leetcode: 'https://leetcode.com/problems/valid-parentheses/', article: 'https://www.geeksforgeeks.org/check-for-balanced-parentheses-in-an-expression/' }, tags: ['stack', 'string'], order: 1 },
    { title: 'Min Stack', slug: 'min-stack', subtopic: 'Stack Design', difficulty: 'Medium', description: 'Design stack that supports push, pop, top and getMin in O(1)', resources: { youtube: 'https://www.youtube.com/watch?v=WxCuL3jleUA', leetcode: 'https://leetcode.com/problems/min-stack/', article: 'https://www.geeksforgeeks.org/design-a-stack-that-supports-getmin-in-o1-time-and-o1-extra-space/' }, tags: ['stack', 'design'], order: 2 },
    { title: 'Evaluate Reverse Polish Notation', slug: 'evaluate-rpn', subtopic: 'Stack', difficulty: 'Medium', description: 'Evaluate an expression in Reverse Polish Notation', resources: { youtube: 'https://www.youtube.com/watch?v=iu0082c4HDE', leetcode: 'https://leetcode.com/problems/evaluate-reverse-polish-notation/', article: 'https://www.geeksforgeeks.org/evaluation-of-postfix-expression/' }, tags: ['stack', 'math'], order: 3 },
    { title: 'Daily Temperatures', slug: 'daily-temperatures', subtopic: 'Monotonic Stack', difficulty: 'Medium', description: 'Find next warmer day for each day', resources: { youtube: 'https://www.youtube.com/watch?v=cTBiBSnjO3c', leetcode: 'https://leetcode.com/problems/daily-temperatures/', article: 'https://www.geeksforgeeks.org/daily-temperatures/' }, tags: ['monotonic-stack', 'array'], order: 4 },
    { title: 'Largest Rectangle in Histogram', slug: 'largest-rectangle-histogram', subtopic: 'Monotonic Stack', difficulty: 'Hard', description: 'Find the largest rectangle in a histogram', resources: { youtube: 'https://www.youtube.com/watch?v=zx5Sw9130L0', leetcode: 'https://leetcode.com/problems/largest-rectangle-in-histogram/', article: 'https://www.geeksforgeeks.org/largest-rectangle-under-histogram/' }, tags: ['monotonic-stack', 'array'], order: 5 },
  ],
  'binary-trees': [
    { title: 'Invert Binary Tree', slug: 'invert-binary-tree', subtopic: 'Tree Traversal', difficulty: 'Easy', description: 'Mirror flip a binary tree', resources: { youtube: 'https://www.youtube.com/watch?v=OnSn2XEQ4MY', leetcode: 'https://leetcode.com/problems/invert-binary-tree/', article: 'https://www.geeksforgeeks.org/write-an-efficient-c-function-to-convert-a-tree-into-its-mirror-tree/' }, tags: ['tree', 'dfs', 'bfs', 'recursion'], order: 1 },
    { title: 'Maximum Depth of Binary Tree', slug: 'max-depth-binary-tree', subtopic: 'DFS', difficulty: 'Easy', description: 'Find the maximum depth/height of a binary tree', resources: { youtube: 'https://www.youtube.com/watch?v=hTM3phVI6YQ', leetcode: 'https://leetcode.com/problems/maximum-depth-of-binary-tree/', article: 'https://www.geeksforgeeks.org/write-a-c-program-to-find-the-maximum-depth-or-height-of-a-tree/' }, tags: ['tree', 'dfs', 'bfs', 'recursion'], order: 2 },
    { title: 'Same Tree', slug: 'same-tree', subtopic: 'DFS', difficulty: 'Easy', description: 'Check if two binary trees are structurally identical', resources: { youtube: 'https://www.youtube.com/watch?v=vRbbcKXCxOw', leetcode: 'https://leetcode.com/problems/same-tree/', article: 'https://www.geeksforgeeks.org/write-c-code-to-determine-if-two-trees-are-identical/' }, tags: ['tree', 'dfs', 'bfs'], order: 3 },
    { title: 'Binary Tree Level Order Traversal', slug: 'level-order-traversal', subtopic: 'BFS', difficulty: 'Medium', description: 'Return nodes in level order as nested array', resources: { youtube: 'https://www.youtube.com/watch?v=6ZnyEApgFYg', leetcode: 'https://leetcode.com/problems/binary-tree-level-order-traversal/', article: 'https://www.geeksforgeeks.org/level-order-tree-traversal/' }, tags: ['tree', 'bfs'], order: 4 },
    { title: 'Validate Binary Search Tree', slug: 'validate-bst', subtopic: 'BST', difficulty: 'Medium', description: 'Determine if a binary tree is a valid BST', resources: { youtube: 'https://www.youtube.com/watch?v=s6ATEkiwi-0', leetcode: 'https://leetcode.com/problems/validate-binary-search-tree/', article: 'https://www.geeksforgeeks.org/a-program-to-check-if-a-binary-tree-is-bst-or-not/' }, tags: ['tree', 'bst', 'dfs'], order: 5 },
    { title: 'Lowest Common Ancestor of BST', slug: 'lca-bst', subtopic: 'BST', difficulty: 'Medium', description: 'Find the lowest common ancestor in a BST', resources: { youtube: 'https://www.youtube.com/watch?v=gs2LMfuOR9k', leetcode: 'https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/', article: 'https://www.geeksforgeeks.org/lowest-common-ancestor-in-a-binary-search-tree/' }, tags: ['tree', 'bst', 'recursion'], order: 6 },
    { title: 'Serialize and Deserialize Binary Tree', slug: 'serialize-deserialize-tree', subtopic: 'Design', difficulty: 'Hard', description: 'Convert tree to/from string representation', resources: { youtube: 'https://www.youtube.com/watch?v=u4JAi2JJhI8', leetcode: 'https://leetcode.com/problems/serialize-and-deserialize-binary-tree/', article: 'https://www.geeksforgeeks.org/serialize-deserialize-binary-tree/' }, tags: ['tree', 'bfs', 'dfs', 'design'], order: 7 },
    { title: 'Binary Tree Maximum Path Sum', slug: 'binary-tree-max-path-sum', subtopic: 'DFS', difficulty: 'Hard', description: 'Find maximum path sum through any nodes', resources: { youtube: 'https://www.youtube.com/watch?v=Hr5cWUld4vU', leetcode: 'https://leetcode.com/problems/binary-tree-maximum-path-sum/', article: 'https://www.geeksforgeeks.org/find-maximum-path-sum-in-a-binary-tree/' }, tags: ['tree', 'dfs', 'dp'], order: 8 },
  ],
  'binary-search': [
    { title: 'Binary Search', slug: 'binary-search-classic', subtopic: 'Classic Binary Search', difficulty: 'Easy', description: 'Implement standard binary search on sorted array', resources: { youtube: 'https://www.youtube.com/watch?v=s4DPM8ct1pI', leetcode: 'https://leetcode.com/problems/binary-search/', article: 'https://www.geeksforgeeks.org/binary-search/' }, tags: ['binary-search', 'array'], order: 1 },
    { title: 'Search in Rotated Sorted Array', slug: 'search-rotated-array', subtopic: 'Modified Binary Search', difficulty: 'Medium', description: 'Search for target in a rotated sorted array', resources: { youtube: 'https://www.youtube.com/watch?v=U8XENwh8Oy8', leetcode: 'https://leetcode.com/problems/search-in-rotated-sorted-array/', article: 'https://www.geeksforgeeks.org/search-an-element-in-a-sorted-and-pivoted-array/' }, tags: ['binary-search', 'array'], order: 2 },
    { title: 'Koko Eating Bananas', slug: 'koko-eating-bananas', subtopic: 'Binary Search on Answer', difficulty: 'Medium', description: 'Find minimum eating speed to finish bananas in h hours', resources: { youtube: 'https://www.youtube.com/watch?v=U2SozAs9RzA', leetcode: 'https://leetcode.com/problems/koko-eating-bananas/', article: 'https://www.geeksforgeeks.org/koko-eating-bananas/' }, tags: ['binary-search', 'greedy'], order: 3 },
    { title: 'Find Peak Element', slug: 'find-peak-element', subtopic: 'Binary Search', difficulty: 'Medium', description: 'Find a peak element in an unsorted array', resources: { youtube: 'https://www.youtube.com/watch?v=HtSuA80QTyo', leetcode: 'https://leetcode.com/problems/find-peak-element/', article: 'https://www.geeksforgeeks.org/find-a-peak-in-a-given-array/' }, tags: ['binary-search', 'array'], order: 4 },
    { title: 'Median of Two Sorted Arrays', slug: 'median-two-sorted-arrays', subtopic: 'Binary Search on Partition', difficulty: 'Hard', description: 'Find median of two sorted arrays in O(log(m+n))', resources: { youtube: 'https://www.youtube.com/watch?v=q6IEA26hvXc', leetcode: 'https://leetcode.com/problems/median-of-two-sorted-arrays/', article: 'https://www.geeksforgeeks.org/median-of-two-sorted-arrays/' }, tags: ['binary-search', 'divide-conquer'], order: 5 },
  ],
  'recursion-backtracking': [
    { title: 'Subsets', slug: 'subsets', subtopic: 'Backtracking', difficulty: 'Medium', description: 'Generate all possible subsets of a set', resources: { youtube: 'https://www.youtube.com/watch?v=REOH22Xwdkk', leetcode: 'https://leetcode.com/problems/subsets/', article: 'https://www.geeksforgeeks.org/backtracking-to-find-all-subsets/' }, tags: ['backtracking', 'bit-manipulation'], order: 1 },
    { title: 'Permutations', slug: 'permutations', subtopic: 'Backtracking', difficulty: 'Medium', description: 'Return all possible permutations of an array', resources: { youtube: 'https://www.youtube.com/watch?v=s7AvT7cGdSo', leetcode: 'https://leetcode.com/problems/permutations/', article: 'https://www.geeksforgeeks.org/write-a-c-program-to-print-all-permutations-of-a-given-string/' }, tags: ['backtracking', 'recursion'], order: 2 },
    { title: 'Combination Sum', slug: 'combination-sum', subtopic: 'Backtracking', difficulty: 'Medium', description: 'Find all combinations summing to target (reuse allowed)', resources: { youtube: 'https://www.youtube.com/watch?v=GBKI9VSKdGg', leetcode: 'https://leetcode.com/problems/combination-sum/', article: 'https://www.geeksforgeeks.org/combinational-sum/' }, tags: ['backtracking', 'array'], order: 3 },
    { title: 'Word Search', slug: 'word-search', subtopic: 'DFS + Backtracking', difficulty: 'Medium', description: 'Find if word exists in 2D board using adjacent cells', resources: { youtube: 'https://www.youtube.com/watch?v=pfiQ_PS1g8E', leetcode: 'https://leetcode.com/problems/word-search/', article: 'https://www.geeksforgeeks.org/search-a-word-in-a-2d-grid-of-characters/' }, tags: ['backtracking', 'dfs', 'matrix'], order: 4 },
    { title: 'N-Queens', slug: 'n-queens', subtopic: 'Backtracking', difficulty: 'Hard', description: 'Place N queens on N×N board with no attacks', resources: { youtube: 'https://www.youtube.com/watch?v=Ph95IHmRp5M', leetcode: 'https://leetcode.com/problems/n-queens/', article: 'https://www.geeksforgeeks.org/n-queen-problem-backtracking-3/' }, tags: ['backtracking', 'recursion'], order: 5 },
    { title: 'Sudoku Solver', slug: 'sudoku-solver', subtopic: 'Backtracking', difficulty: 'Hard', description: 'Solve a Sudoku puzzle by backtracking', resources: { youtube: 'https://www.youtube.com/watch?v=JzONv5kaPAM', leetcode: 'https://leetcode.com/problems/sudoku-solver/', article: 'https://www.geeksforgeeks.org/sudoku-backtracking-7/' }, tags: ['backtracking', 'matrix'], order: 6 },
  ],
  'dynamic-programming': [
    { title: 'Climbing Stairs', slug: 'climbing-stairs', subtopic: '1D DP', difficulty: 'Easy', description: 'Count distinct ways to climb n stairs (1 or 2 steps)', resources: { youtube: 'https://www.youtube.com/watch?v=Y0lT9Fck7qI', leetcode: 'https://leetcode.com/problems/climbing-stairs/', article: 'https://www.geeksforgeeks.org/count-ways-reach-nth-stair/' }, tags: ['dp', 'fibonacci'], order: 1 },
    { title: 'House Robber', slug: 'house-robber', subtopic: '1D DP', difficulty: 'Medium', description: 'Max money robbed without robbing adjacent houses', resources: { youtube: 'https://www.youtube.com/watch?v=73r3KWiEvyk', leetcode: 'https://leetcode.com/problems/house-robber/', article: 'https://www.geeksforgeeks.org/find-maximum-possible-stolen-value-houses/' }, tags: ['dp', 'array'], order: 2 },
    { title: 'Coin Change', slug: 'coin-change', subtopic: 'Unbounded Knapsack', difficulty: 'Medium', description: 'Fewest coins to make up given amount', resources: { youtube: 'https://www.youtube.com/watch?v=H9bfqozjoqs', leetcode: 'https://leetcode.com/problems/coin-change/', article: 'https://www.geeksforgeeks.org/coin-change-dp-7/' }, tags: ['dp', 'bfs'], order: 3 },
    { title: 'Longest Common Subsequence', slug: 'longest-common-subsequence', subtopic: '2D DP', difficulty: 'Medium', description: 'Find length of LCS of two strings', resources: { youtube: 'https://www.youtube.com/watch?v=Ua0GhsJSlWM', leetcode: 'https://leetcode.com/problems/longest-common-subsequence/', article: 'https://www.geeksforgeeks.org/longest-common-subsequence-dp-4/' }, tags: ['dp', 'string'], order: 4 },
    { title: 'Longest Increasing Subsequence', slug: 'longest-increasing-subsequence', subtopic: '1D DP + Binary Search', difficulty: 'Medium', description: 'Find length of longest strictly increasing subsequence', resources: { youtube: 'https://www.youtube.com/watch?v=cjWnW0hdF1Y', leetcode: 'https://leetcode.com/problems/longest-increasing-subsequence/', article: 'https://www.geeksforgeeks.org/longest-increasing-subsequence-dp-3/' }, tags: ['dp', 'binary-search'], order: 5 },
    { title: '0/1 Knapsack Problem', slug: '0-1-knapsack', subtopic: '2D DP (Knapsack)', difficulty: 'Medium', description: 'Maximize value with weight constraint (each item once)', resources: { youtube: 'https://www.youtube.com/watch?v=8LusJS5-AGo', leetcode: 'https://leetcode.com/problems/ones-and-zeroes/', article: 'https://www.geeksforgeeks.org/0-1-knapsack-problem-dp-10/' }, tags: ['dp', 'knapsack'], order: 6 },
    { title: 'Edit Distance', slug: 'edit-distance', subtopic: '2D DP', difficulty: 'Hard', description: 'Minimum operations to convert word1 to word2', resources: { youtube: 'https://www.youtube.com/watch?v=XYi2-LPrwm4', leetcode: 'https://leetcode.com/problems/edit-distance/', article: 'https://www.geeksforgeeks.org/edit-distance-dp-5/' }, tags: ['dp', 'string'], order: 7 },
    { title: 'Burst Balloons', slug: 'burst-balloons', subtopic: 'Interval DP', difficulty: 'Hard', description: 'Maximize coins collected by bursting balloons', resources: { youtube: 'https://www.youtube.com/watch?v=VFskby7lUbw', leetcode: 'https://leetcode.com/problems/burst-balloons/', article: 'https://www.geeksforgeeks.org/burst-balloon-to-maximize-coins/' }, tags: ['dp', 'memoization'], order: 8 },
  ],
  graphs: [
    { title: 'Number of Islands', slug: 'number-of-islands', subtopic: 'DFS/BFS on Grid', difficulty: 'Medium', description: 'Count number of islands in a 2D grid', resources: { youtube: 'https://www.youtube.com/watch?v=pV2kpPD66nE', leetcode: 'https://leetcode.com/problems/number-of-islands/', article: 'https://www.geeksforgeeks.org/find-the-number-of-islands/' }, tags: ['dfs', 'bfs', 'union-find', 'matrix'], order: 1 },
    { title: 'Clone Graph', slug: 'clone-graph', subtopic: 'BFS/DFS', difficulty: 'Medium', description: 'Deep copy of an undirected graph', resources: { youtube: 'https://www.youtube.com/watch?v=mQeF6bN8hMk', leetcode: 'https://leetcode.com/problems/clone-graph/', article: 'https://www.geeksforgeeks.org/clone-an-undirected-graph/' }, tags: ['dfs', 'bfs', 'hash-map'], order: 2 },
    { title: 'Course Schedule (Topological Sort)', slug: 'course-schedule', subtopic: 'Topological Sort', difficulty: 'Medium', description: 'Detect cycle in directed graph (prerequisite check)', resources: { youtube: 'https://www.youtube.com/watch?v=EgI5nU9etnU', leetcode: 'https://leetcode.com/problems/course-schedule/', article: 'https://www.geeksforgeeks.org/detect-cycle-in-a-graph/' }, tags: ['topological-sort', 'bfs', 'dfs'], order: 3 },
    { title: 'Pacific Atlantic Water Flow', slug: 'pacific-atlantic-water-flow', subtopic: 'Multi-source BFS/DFS', difficulty: 'Medium', description: 'Find cells where water can flow to both oceans', resources: { youtube: 'https://www.youtube.com/watch?v=s-VkcjyB55E', leetcode: 'https://leetcode.com/problems/pacific-atlantic-water-flow/', article: 'https://www.geeksforgeeks.org/pacific-atlantic-water-flow/' }, tags: ['dfs', 'bfs', 'matrix'], order: 4 },
    { title: 'Dijkstra\'s Shortest Path', slug: 'dijkstra-shortest-path', subtopic: 'Shortest Path', difficulty: 'Medium', description: 'Find shortest path from source to all vertices', resources: { youtube: 'https://www.youtube.com/watch?v=XB4MIexjvY0', leetcode: 'https://leetcode.com/problems/network-delay-time/', article: 'https://www.geeksforgeeks.org/dijkstras-shortest-path-algorithm-greedy-algo-7/' }, tags: ['heap', 'shortest-path', 'greedy'], order: 5 },
    { title: 'Word Ladder', slug: 'word-ladder', subtopic: 'BFS (Shortest Path)', difficulty: 'Hard', description: 'Transform beginWord to endWord using shortest chain', resources: { youtube: 'https://www.youtube.com/watch?v=h9iTnkgv05E', leetcode: 'https://leetcode.com/problems/word-ladder/', article: 'https://www.geeksforgeeks.org/word-ladder-length-of-shortest-chain-to-reach-a-target-word/' }, tags: ['bfs', 'hash-set', 'string'], order: 6 },
  ],
  heaps: [
    { title: 'Kth Largest Element in Array', slug: 'kth-largest-element', subtopic: 'Min-Heap', difficulty: 'Medium', description: 'Find kth largest element in an unsorted array', resources: { youtube: 'https://www.youtube.com/watch?v=XEmy13g1Qxc', leetcode: 'https://leetcode.com/problems/kth-largest-element-in-an-array/', article: 'https://www.geeksforgeeks.org/k-largestor-smallest-elements-in-an-array/' }, tags: ['heap', 'quick-select', 'sorting'], order: 1 },
    { title: 'Top K Frequent Elements', slug: 'top-k-frequent-elements', subtopic: 'Heap / Bucket Sort', difficulty: 'Medium', description: 'Return k most frequent elements', resources: { youtube: 'https://www.youtube.com/watch?v=YPTqKIgVk-k', leetcode: 'https://leetcode.com/problems/top-k-frequent-elements/', article: 'https://www.geeksforgeeks.org/find-k-numbers-occurrences-given-array/' }, tags: ['heap', 'hash-map', 'bucket-sort'], order: 2 },
    { title: 'Find Median from Data Stream', slug: 'find-median-data-stream', subtopic: 'Two Heaps', difficulty: 'Hard', description: 'Design structure to find median in O(log n)', resources: { youtube: 'https://www.youtube.com/watch?v=itmhHWaHupI', leetcode: 'https://leetcode.com/problems/find-median-from-data-stream/', article: 'https://www.geeksforgeeks.org/median-of-stream-of-integers-running-integers/' }, tags: ['heap', 'design', 'two-pointers'], order: 3 },
    { title: 'Task Scheduler', slug: 'task-scheduler', subtopic: 'Greedy + Heap', difficulty: 'Medium', description: 'Find minimum intervals to execute all tasks with cooldown', resources: { youtube: 'https://www.youtube.com/watch?v=s8p8ukTyA2I', leetcode: 'https://leetcode.com/problems/task-scheduler/', article: 'https://www.geeksforgeeks.org/task-scheduler/' }, tags: ['heap', 'greedy', 'hash-map'], order: 4 },
  ],
};

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      Topic.deleteMany({}),
      Problem.deleteMany({}),
    ]);
    console.log('Cleared existing topics and problems');

    // Insert topics
    const insertedTopics = await Topic.insertMany(topics);
    console.log(`Inserted ${insertedTopics.length} topics`);

    const topicSlugToId = insertedTopics.reduce((acc, t) => {
      acc[t.slug] = t._id;
      return acc;
    }, {});

    // Insert problems
    const allProblems = [];
    for (const [slug, problems] of Object.entries(problemsData)) {
      const topicId = topicSlugToId[slug];
      if (!topicId) continue;
      problems.forEach((p) => allProblems.push({ ...p, topicId }));
    }

    const insertedProblems = await Problem.insertMany(allProblems);
    console.log(`Inserted ${insertedProblems.length} problems`);

    // Update totalProblems count per topic
    const countAgg = await Problem.aggregate([
      { $group: { _id: '$topicId', count: { $sum: 1 } } },
    ]);
    await Promise.all(
      countAgg.map(({ _id, count }) => Topic.findByIdAndUpdate(_id, { totalProblems: count }))
    );

    // Create demo admin user
    const adminExists = await User.findOne({ email: 'admin@dsasheet.com' });
    if (!adminExists) {
      await User.create({
        name: 'Admin',
        email: 'admin@dsasheet.com',
        password: 'Admin@123',
        role: 'admin',
      });
      console.log('Created admin user: admin@dsasheet.com / Admin@123');
    }

    // Create demo student user
    const studentExists = await User.findOne({ email: 'student@dsasheet.com' });
    if (!studentExists) {
      await User.create({
        name: 'Demo Student',
        email: 'student@dsasheet.com',
        password: 'Student@123',
        role: 'student',
      });
      console.log('Created student user: student@dsasheet.com / Student@123');
    }

    console.log('\n✅ Seeding complete!');
    console.log('Demo accounts:');
    console.log('  Admin    → admin@dsasheet.com    / Admin@123');
    console.log('  Student  → student@dsasheet.com  / Student@123');
  } catch (error) {
    console.error('Seeding failed:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

seed();
