#!/bin/bash
# scripts/create-memory-entry.sh — 在“每日单文件”项目记忆中追加一条记录
# [Codex 指令]: 任何项目改动落地后，都必须先生成一条记忆，再继续提交或执行 check-p0。

set -euo pipefail

slug=""
title=""
summary=""
scope=""

while [ $# -gt 0 ]; do
  case "$1" in
    --slug)
      slug="${2:-}"
      shift 2
      ;;
    --title)
      title="${2:-}"
      shift 2
      ;;
    --summary)
      summary="${2:-}"
      shift 2
      ;;
    --scope)
      scope="${2:-}"
      shift 2
      ;;
    *)
      echo "未知参数: $1" >&2
      exit 1
      ;;
  esac
done

if [ -z "$slug" ] || [ -z "$title" ] || [ -z "$summary" ] || [ -z "$scope" ]; then
  cat <<'EOF' >&2
用法:
  ./scripts/create-memory-entry.sh --slug <slug> --title <标题> --summary <摘要> --scope <范围>

示例:
  ./scripts/create-memory-entry.sh \
    --slug harness-memory-system \
    --title "建立项目记忆系统" \
    --summary "新增项目记忆目录、脚本、校验与 hook。" \
    --scope "repo,harness"
EOF
  exit 1
fi

safe_slug="$(printf '%s' "$slug" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9._-]+/-/g; s/^-+//; s/-+$//; s/-+/-/g')"
if [ -z "$safe_slug" ]; then
  echo "slug 归一化后为空，请提供可识别标识" >&2
  exit 1
fi

timestamp="$(TZ=Asia/Shanghai date '+%Y-%m-%d  %H:%M')"
date_part="$(TZ=Asia/Shanghai date '+%Y-%m-%d')"
entry_dir="docs/project-memory/entries"
entry_path="${entry_dir}/${date_part}.md"
index_path="docs/project-memory/MEMORY.md"

mkdir -p "$entry_dir"

changed_files="$(python3 - <<'PY'
from __future__ import annotations

import subprocess

def read_lines(command: list[str]) -> list[str]:
    completed = subprocess.run(command, check=True, capture_output=True, text=True)
    return [line.strip() for line in completed.stdout.splitlines() if line.strip()]

tracked = read_lines(["git", "diff", "--name-only", "HEAD", "--"])
untracked = read_lines(["git", "ls-files", "--others", "--exclude-standard"])

changed: list[str] = []
seen: set[str] = set()
for path in tracked + untracked:
    if path.startswith("docs/project-memory/") or path.startswith("tmp/"):
        continue
    if path in seen:
        continue
    seen.add(path)
    changed.append(path)

if not changed:
    print("- 无：创建记忆时未检测到非记忆文件差异，请按实际情况补充。")
else:
    for path in changed:
        print(f"- `{path}`")
PY
)"

if [ ! -f "$entry_path" ]; then
  cat > "$entry_path" <<EOF
# ${date_part} 项目记忆

> 本文件记录 ${date_part} 当天的全部项目改动记忆。
> 每次新增记录都必须追加一条新的时间块，禁止覆盖当天已有历史。

EOF
fi

cat >> "$entry_path" <<EOF
## ${timestamp} | ${title}

记录时间: ${timestamp}
记录范围: ${scope}
记录主题: ${title}
记录标识: ${safe_slug}

### 变更摘要

${summary}

### 背景与目标

- [必填] 说明本次改动要解决的问题、触发原因，以及希望稳定下来的结果。

### 本次决策

- [必填] 说明本次采用的方案、为什么这样取舍，以及与替代方案相比舍弃了什么。

### 关键实现

- [必填] 拆解关键实现、涉及的约束处理、兼容性考虑、边界条件和重要细节。

### 影响文件

${changed_files}

### 风险与未决项

- [必填] 说明当前仍存在的风险、未覆盖场景、依赖前置条件，若没有也要明确写“无”。

### 验证与证据

- [必填] 记录已执行的命令、人工检查、截图/日志证据、以及仍未验证的部分。

### 下一步接力

- 无

EOF

python3 - <<'PY' "$index_path" "$entry_path" "$timestamp" "$title"
from __future__ import annotations

import sys
from pathlib import Path

index_path = Path(sys.argv[1])
entry_path = Path(sys.argv[2])
timestamp = sys.argv[3]
title = sys.argv[4]
relative_entry = entry_path.relative_to(index_path.parent)
latest_line = f"- `{timestamp}` [{title}]({relative_entry.as_posix()})"

if index_path.exists():
    content = index_path.read_text(encoding="utf-8")
else:
    content = """# 项目记忆索引

最近更新时间: 待更新

## 最新条目

## 目录说明

- `entries/YYYY-MM-DD.md`：按天存储的项目记忆文件
- 每条记忆必须包含真实准确到分钟的记录时间，格式固定为 `YYYY-MM-DD  HH:MM`
- 任何项目改动在进入提交或 `make check-p0` 前，都必须有一条对应的记忆记录
"""

lines = content.splitlines()
updated = False
for idx, line in enumerate(lines):
    if line.startswith("最近更新时间: "):
        lines[idx] = f"最近更新时间: {timestamp}"
        updated = True
        break
if not updated:
    lines.insert(1, f"最近更新时间: {timestamp}")

try:
    latest_idx = lines.index("## 最新条目")
except ValueError:
    lines.extend(["", "## 最新条目"])
    latest_idx = len(lines) - 1

existing_entries: list[str] = []
insert_idx = latest_idx + 1
while insert_idx < len(lines) and lines[insert_idx].strip() == "":
    insert_idx += 1
while insert_idx < len(lines) and lines[insert_idx].startswith("- "):
    existing_entries.append(lines[insert_idx])
    insert_idx += 1

existing_entries = [line for line in existing_entries if line != latest_line]
existing_entries.insert(0, latest_line)

rebuilt = lines[: latest_idx + 1] + [""] + existing_entries
tail_idx = insert_idx
if tail_idx < len(lines):
    rebuilt.extend([""] + lines[tail_idx:])

index_path.parent.mkdir(parents=True, exist_ok=True)
index_path.write_text("\n".join(rebuilt).rstrip() + "\n", encoding="utf-8")
PY

echo "✅ 已在每日记忆文件中追加记录: ${entry_path}"
echo "⚠️ 请在提交前补全“背景与目标 / 本次决策 / 关键实现 / 风险与未决项 / 验证与证据”，并移除 [必填] 占位提示。"
