"use client";

import { Button, Card, Input, Select, Space, Switch, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";

import type { BackofficeRole, BackofficeRoleAssignmentDTO } from "@/types/backoffice";

interface AccessControlPanelProps {
  title: string;
  keywordPlaceholder: string;
  searchText: string;
  roleText: string;
  enabledText: string;
  saveText: string;
  keyword: string;
  onKeywordChange: (value: string) => void;
  onSearch: () => void;
  rows: BackofficeRoleAssignmentDTO[];
  loading: boolean;
  drafts: Record<string, { role: BackofficeRole; backoffice_enabled: boolean }>;
  onDraftChange: (userId: string, next: { role: BackofficeRole; backoffice_enabled: boolean }) => void;
  onSave: (userId: string) => void;
  canWrite: boolean;
}

function toDisplayDate(raw: string | null): string {
  if (!raw) {
    return "-";
  }
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? raw : date.toLocaleString();
}

export function AccessControlPanel({
  title,
  keywordPlaceholder,
  searchText,
  roleText,
  enabledText,
  saveText,
  keyword,
  onKeywordChange,
  onSearch,
  rows,
  loading,
  drafts,
  onDraftChange,
  onSave,
  canWrite,
}: AccessControlPanelProps) {
  const columns: ColumnsType<BackofficeRoleAssignmentDTO> = [
    {
      title: "User",
      dataIndex: "email",
      key: "email",
      render: (_: string, row) => (
        <Space direction="vertical" size={0}>
          <Typography.Text>{row.name}</Typography.Text>
          <Typography.Text type="secondary">{row.email}</Typography.Text>
        </Space>
      ),
    },
    {
      title: roleText,
      dataIndex: "role",
      key: "role",
      width: 180,
      render: (_: string, row) => {
        const draft = drafts[row.id] ?? { role: row.role, backoffice_enabled: row.backoffice_enabled };
        return (
          <Select
            style={{ width: 140 }}
            disabled={!canWrite}
            value={draft.role}
            options={[
              { label: "Owner", value: "owner" },
              { label: "Editor", value: "editor" },
              { label: "Analyst", value: "analyst" },
            ]}
            onChange={(value: BackofficeRole) => {
              onDraftChange(row.id, {
                role: value,
                backoffice_enabled: draft.backoffice_enabled,
              });
            }}
          />
        );
      },
    },
    {
      title: enabledText,
      dataIndex: "backoffice_enabled",
      key: "backoffice_enabled",
      width: 180,
      render: (_: boolean, row) => {
        const draft = drafts[row.id] ?? { role: row.role, backoffice_enabled: row.backoffice_enabled };
        return (
          <Switch
            checked={draft.backoffice_enabled}
            disabled={!canWrite}
            onChange={(checked) => {
              onDraftChange(row.id, {
                role: draft.role,
                backoffice_enabled: checked,
              });
            }}
          />
        );
      },
    },
    {
      title: "Raw",
      dataIndex: "raw_cms_role",
      key: "raw_cms_role",
      width: 140,
      render: (value: string) => <Tag>{value}</Tag>,
    },
    {
      title: "Last Login",
      dataIndex: "last_backoffice_login_at",
      key: "last_backoffice_login_at",
      width: 220,
      render: (value: string | null) => toDisplayDate(value),
    },
    {
      title: "",
      key: "action",
      width: 120,
      render: (_: string, row) => (
        <Button type="primary" disabled={!canWrite} onClick={() => onSave(row.id)}>
          {saveText}
        </Button>
      ),
    },
  ];

  return (
    <Card title={title}>
      <Space direction="vertical" size={12} style={{ width: "100%" }}>
        <Space>
          <Input
            allowClear
            style={{ width: 260 }}
            placeholder={keywordPlaceholder}
            value={keyword}
            onChange={(event) => onKeywordChange(event.target.value)}
          />
          <Button onClick={onSearch}>{searchText}</Button>
        </Space>
        <Table rowKey="id" dataSource={rows} columns={columns} loading={loading} size="small" pagination={{ pageSize: 10 }} />
      </Space>
    </Card>
  );
}
