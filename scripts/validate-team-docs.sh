#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

files=(AGENTS.md HEARTBEAT.md README.md SOUL.md TOOLS.md USER.md)

for f in "${files[@]}"; do
  [ -s "$f" ] || { echo "DOC_CHECK_FAIL reason=missing_or_empty file=$f"; exit 1; }
  grep -qE '^## .+ / .+' "$f" || { echo "DOC_CHECK_FAIL reason=missing_bilingual_heading file=$f"; exit 1; }
done

grep -q '/task <需求>' AGENTS.md || { echo 'DOC_CHECK_FAIL reason=missing_command_contract'; exit 1; }
grep -q 'queued -> running -> codex_done -> pr_open -> ci_running -> review_running -> ready_to_merge -> merged' AGENTS.md || {
  echo 'DOC_CHECK_FAIL reason=missing_state_machine'; exit 1;
}

grep -q 'retry.sh' TOOLS.md || { echo 'DOC_CHECK_FAIL reason=missing_retry_contract'; exit 1; }
grep -q 'check_ci.sh' TOOLS.md || { echo 'DOC_CHECK_FAIL reason=missing_check_ci_contract'; exit 1; }
grep -q 'review_codex.sh' TOOLS.md || { echo 'DOC_CHECK_FAIL reason=missing_review_contract'; exit 1; }
grep -q 'notify_feishu.sh' TOOLS.md || { echo 'DOC_CHECK_FAIL reason=missing_notify_contract'; exit 1; }
grep -q 'cleanup.sh' TOOLS.md || { echo 'DOC_CHECK_FAIL reason=missing_cleanup_contract'; exit 1; }

grep -q '5 分钟' HEARTBEAT.md || { echo 'DOC_CHECK_FAIL reason=missing_5m_tick'; exit 1; }
grep -q '24 小时' HEARTBEAT.md || { echo 'DOC_CHECK_FAIL reason=missing_daily_cleanup'; exit 1; }

if grep -RInE '(apiKey=|token=|secret=|password=)' "${files[@]}" >/dev/null 2>&1; then
  echo 'DOC_CHECK_FAIL reason=secret_pattern_detected'
  exit 1
fi

echo 'DOC_CHECK_OK files=6'
