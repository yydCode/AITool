#!/bin/bash
# scripts/check-memory.sh — 校验当前改动是否包含合规的“每日单文件”项目记忆
# [Codex 指令]: 任何非记忆类改动都必须附带项目记忆条目和索引更新，否则禁止通过 check-p0。

set -euo pipefail

echo "🧠 检查项目记忆记录..."

python3 - <<'PY'
from __future__ import annotations

import re
import subprocess
import sys
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path.cwd()
MEMORY_ROOT = ROOT / "docs" / "project-memory"
INDEX_PATH = MEMORY_ROOT / "MEMORY.md"
EXCLUDED_PREFIXES = ("docs/project-memory/", "tmp/")
REQUIRED_HEADINGS = (
    "### 变更摘要",
    "### 背景与目标",
    "### 本次决策",
    "### 关键实现",
    "### 影响文件",
    "### 风险与未决项",
    "### 验证与证据",
    "### 下一步接力",
)
ENTRY_HEADING_PATTERN = re.compile(r"^## (\d{4}-\d{2}-\d{2}  \d{2}:\d{2}) \| (.+)$", re.MULTILINE)
TIMESTAMP_PATTERN = re.compile(r"^记录时间: (\d{4}-\d{2}-\d{2}  \d{2}:\d{2})$", re.MULTILINE)
FIELD_PATTERNS = {
    "记录范围": re.compile(r"^记录范围: (.+)$", re.MULTILINE),
    "记录主题": re.compile(r"^记录主题: (.+)$", re.MULTILINE),
    "记录标识": re.compile(r"^记录标识: (.+)$", re.MULTILINE),
}


def read_lines(command: list[str]) -> list[str]:
    completed = subprocess.run(command, check=True, capture_output=True, text=True)
    return [line.strip() for line in completed.stdout.splitlines() if line.strip()]


tracked = read_lines(["git", "diff", "--name-only", "HEAD", "--"])
untracked = read_lines(["git", "ls-files", "--others", "--exclude-standard"])
untracked_set = set(untracked)

changed: list[str] = []
seen: set[str] = set()
for path in tracked + untracked:
    if path in seen:
        continue
    seen.add(path)
    changed.append(path)

non_memory_changes = [
    path for path in changed if not path.startswith(EXCLUDED_PREFIXES)
]

if not non_memory_changes:
    print("✅ 未检测到需要记忆约束的非记忆类改动")
    raise SystemExit(0)

memory_entry_changes = [
    path
    for path in changed
    if path.startswith("docs/project-memory/entries/") and path.endswith(".md")
]

if not memory_entry_changes:
    print("❌ 检测到项目改动，但没有新增或更新 `docs/project-memory/entries/` 下的每日记忆文件")
    raise SystemExit(1)

if str(INDEX_PATH.relative_to(ROOT)) not in changed:
    print("❌ 检测到项目改动，但没有同步更新 `docs/project-memory/MEMORY.md` 索引")
    raise SystemExit(1)

now = datetime.now(ZoneInfo("Asia/Shanghai"))

added_timestamp_lines = 0

for relative_path in memory_entry_changes:
    path = ROOT / relative_path
    if not path.exists():
        print(f"❌ 记忆条目不存在: {relative_path}")
        raise SystemExit(1)

    content = path.read_text(encoding="utf-8")
    if not content.startswith(f"# {path.stem} 项目记忆"):
        print(f"❌ 每日记忆文件标题不符合约定: {relative_path}")
        raise SystemExit(1)

    headings = ENTRY_HEADING_PATTERN.findall(content)
    if not headings:
        print(f"❌ 每日记忆文件缺少按时间分块的二级标题: {relative_path}")
        raise SystemExit(1)

    timestamp_matches = TIMESTAMP_PATTERN.findall(content)
    if not timestamp_matches:
        print(f"❌ 记忆条目缺少合法时间格式: {relative_path}")
        print("   需要形如 `记录时间: 2026-04-16  19:01`，日期与时间之间必须保留两个空格")
        raise SystemExit(1)

    file_name_match = re.match(r"^(\d{4}-\d{2}-\d{2})\.md$", path.name)
    if not file_name_match:
        print(f"❌ 每日记忆文件名不符合约定: {relative_path}")
        raise SystemExit(1)

    file_date = file_name_match.group(1)
    for timestamp_str in timestamp_matches:
        timestamp = datetime.strptime(timestamp_str, "%Y-%m-%d  %H:%M").replace(tzinfo=ZoneInfo("Asia/Shanghai"))
        if timestamp > now + timedelta(minutes=1):
            print(f"❌ 记忆条目时间晚于当前系统时间: {relative_path} -> {timestamp_str}")
            raise SystemExit(1)
        if not timestamp_str.startswith(f"{file_date}  "):
            print(f"❌ 每日记忆文件中的记录时间与文件日期不一致: {relative_path} -> {timestamp_str}")
            raise SystemExit(1)

    for field_name, pattern in FIELD_PATTERNS.items():
        field_matches = pattern.findall(content)
        if not field_matches or any(not value.strip() for value in field_matches):
            print(f"❌ 记忆条目缺少必填字段 `{field_name}`: {relative_path}")
            raise SystemExit(1)

    blocks = re.split(r"(?=^## \d{4}-\d{2}-\d{2}  \d{2}:\d{2} \| .+$)", content, flags=re.MULTILINE)
    entry_blocks = [block for block in blocks if block.startswith("## ")]

    if len(entry_blocks) != len(headings):
        print(f"❌ 每日记忆文件分块解析失败，请检查标题格式: {relative_path}")
        raise SystemExit(1)

    for block in entry_blocks:
        heading_match = ENTRY_HEADING_PATTERN.search(block)
        timestamp_match = TIMESTAMP_PATTERN.search(block)
        if heading_match is None or timestamp_match is None:
            print(f"❌ 记忆条目缺少标题或记录时间: {relative_path}")
            raise SystemExit(1)

        heading_timestamp, heading_title = heading_match.groups()
        record_timestamp = timestamp_match.group(1)
        if record_timestamp != heading_timestamp:
            print(f"❌ 记忆条目标题时间与记录时间不一致: {relative_path} -> {heading_title}")
            raise SystemExit(1)

        theme_match = FIELD_PATTERNS["记录主题"].search(block)
        if theme_match is None or theme_match.group(1).strip() != heading_title.strip():
            print(f"❌ 记忆条目标题与记录主题不一致: {relative_path} -> {heading_title}")
            raise SystemExit(1)

        for field_name, pattern in FIELD_PATTERNS.items():
            field_match = pattern.search(block)
            if field_match is None or not field_match.group(1).strip():
                print(f"❌ 记忆条目缺少必填字段 `{field_name}`: {relative_path} -> {heading_title}")
                raise SystemExit(1)

        for heading in REQUIRED_HEADINGS:
            if heading not in block:
                print(f"❌ 记忆条目缺少必需章节 `{heading}`: {relative_path} -> {heading_title}")
                raise SystemExit(1)

        sections = re.findall(
            r"^### ([^\n]+)\n\n([\s\S]*?)(?=^### [^\n]+\n\n|\Z)",
            block,
            flags=re.MULTILINE,
        )
        for section_name, section_body in sections:
            if not section_body.strip():
                print(f"❌ 记忆条目章节内容为空: {relative_path} -> {heading_title} / {section_name}")
                raise SystemExit(1)

    if "待补充" in content:
        print(f"❌ 记忆条目仍包含占位文本“待补充”: {relative_path}")
        raise SystemExit(1)

    if "请补充" in content:
        print(f"❌ 记忆条目仍包含提示性占位文本“请补充”: {relative_path}")
        raise SystemExit(1)

    if re.search(r"^-\s*\[必填\]", content, flags=re.MULTILINE):
        print(f"❌ 记忆条目仍包含 `[必填]` 占位提示: {relative_path}")
        raise SystemExit(1)

    if relative_path in untracked_set:
        added_timestamp_lines += len(
            re.findall(r"^记录时间: \d{4}-\d{2}-\d{2}  \d{2}:\d{2}$", content, flags=re.MULTILINE)
        )
    else:
        diff = subprocess.run(
            ["git", "diff", "--unified=0", "HEAD", "--", relative_path],
            check=True,
            capture_output=True,
            text=True,
        ).stdout
        added_timestamp_lines += len(
            re.findall(r"^\+记录时间: \d{4}-\d{2}-\d{2}  \d{2}:\d{2}$", diff, flags=re.MULTILINE)
        )

if added_timestamp_lines == 0:
    print("❌ 检测到项目改动，但每日记忆文件中没有新增带时间戳的记录块")
    raise SystemExit(1)

print("✅ 项目记忆记录合规")
PY
