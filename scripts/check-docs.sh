#!/bin/bash
# scripts/check-docs.sh — 检测文档中引用的文件路径是否仍然存在
# [Codex 指令]: 文档修剪时先运行此脚本，快速发现过时引用。

echo "📝 检查文档中的文件引用..."
python3 - <<'PY'
from __future__ import annotations

import re
import sys
from pathlib import Path

root = Path.cwd()
doc_files: list[Path] = [root / "AGENTS.md"]
doc_files.extend(sorted((root / "docs").rglob("*.md")))
doc_files.extend(sorted(root.glob("*/AGENTS.md")))

link_pattern = re.compile(r"\[[^\]]+\]\(([^)]+)\)")
errors: list[str] = []

for doc_file in doc_files:
    if not doc_file.exists():
        continue

    content = doc_file.read_text(encoding="utf-8")
    for raw_target in link_pattern.findall(content):
        target = raw_target.strip()
        if not target:
            continue
        if target.startswith(("http://", "https://", "mailto:", "#")):
            continue

        target_no_query = target.split("?", 1)[0]
        target_no_fragment = target_no_query.split("#", 1)[0]
        if not target_no_fragment:
            continue

        resolved = (doc_file.parent / target_no_fragment).resolve()
        if not resolved.exists():
            errors.append(
                f"  ❌ {doc_file.relative_to(root)} 引用了不存在路径: {target_no_fragment}"
            )

if errors:
    print("\n".join(errors))
    print(f"⚠️ 共发现 {len(errors)} 处失效文档引用")
    sys.exit(1)

print("✅ 所有文档引用均有效")
PY
