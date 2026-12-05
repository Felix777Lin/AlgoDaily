// 本文件由 scripts/sync-daily.mjs 自动生成，请勿手动修改。
// 数据来源：https://github.com/Felix777Lin/Aigorithm-Contest.git（main 分支）Daily_Problems
import type { SolveRecord } from '../types';

export const DAILY_RECORDS: SolveRecord[] = [
  {
    "id": "daily-20261203-2276A",
    "title": "2276A",
    "source": "Codeforces",
    "url": "https://codeforces.com/problemset/problem/2276/A",
    "category": "other",
    "tags": [],
    "date": "2026-12-03",
    "note": "## Codeforcce-2276-A\r\n\r\n原题链接：[Problem - A - Codeforces](https://codeforces.com/contest/2276/problem/A)\r\n\r\n## 题意\r\n\r\n有 a 片芝士和 b 片香肠，必须全部用完，不能剩余。每个三明治至少包含 1 片芝士和 1 片香肠，且芝士数量必须严格大于香肠。求最多能制作多少个三明治，无法分配则输出 -1。\r\n\r\n## 思路\r\n\r\n设最多制作 n 个三明治。\r\n\r\n- 每个三明治至少 1 片香肠，且 b 片香肠必须全部用完，所以 `n <= b`。\r\n- 每个三明治芝士严格多于香肠，即芝士数大于等于香肠数加 1；对所有三明治求和，得到 `a ＞= b + n`，所以 `n ＜= a - b`。\r\n- 两者取较小值，答案为 `min(b, a-b)`；当 `a＜=b` 时无法满足，输出 -1。AC代码如下：\r\n\r\n```c++\r\n#include <bits/stdc++.h>\r\nusing namespace std;\r\ntypedef long long LL;\r\n\r\nint main()\r\n{\r\n    auto start_clock = chrono::high_resolution_clock::now();\r\n    ios::sync_with_stdio(false), cin.tie(nullptr);\r\n    int t;\r\n    cin >> t;\r\n    while (t--)\r\n    {\r\n        int a, b;\r\n        cin >> a >> b;\r\n        if (a < 1 || b < 1 || a <= b)\r\n        {\r\n            cout << -1 << '\\n';\r\n        }\r\n        else\r\n            cout << min(b, a - b) << '\\n';\r\n    }\r\n         << \" ms\" << endl;\r\n    return 0;\r\n}\r\n```"
  }
];
