"use client";

import { Button, Card, Input, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";

import type { BackofficeAuditLogDTO } from "@/types/backoffice";

interface AuditCenterPanelProps {
  title: string;
  actionFilterLabel: string;
  userFilterLabel: string;
  searchLabel: string;
  actionFilter: string;
  userFilter: string;
  onActionFilterChange: (value: string) => void;
  onUserFilterChange: (value: string) => void;
  onSearch: () => void;
  rows: BackofficeAuditLogDTO[];
  loading: boolean;
}

function toDisplayDate(raw: string): string {
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? raw : date.toLocaleString();
}

export function AuditCenterPanel({
  title,
  actionFilterLabel,
  userFilterLabel,
  searchLabel,
  actionFilter,
  userFilter,
  onActionFilterChange,
  onUserFilterChange,
  onSearch,
  rows,
  loading,
}: AuditCenterPanelProps) {
  const columns: ColumnsType<BackofficeAuditLogDTO> = [
    { title: "ID", dataIndex: "id", key: "id", width: 180, render: (value: string) => <Typography.Text code>{value}</Typography.Text> },
    { title: "Action", dataIndex: "action", key: "action", width: 220, render: (value: string) => <Tag color="purple">{value}</Tag> },
    {
      title: "Resource",
      dataIndex: "resource_type",
      key: "resource_type",
      width: 240,
      render: (_: string, row) => `${row.resource_type}:${row.resource_id ?? "-"}`,
    },
    { title: "User", dataIndex: "user_id", key: "user_id", width: 180, render: (value: string | null) => value ?? "-" },
    { title: "Time", dataIndex: "created_at", key: "created_at", width: 200, render: (value: string) => toDisplayDate(value) },
  ];

  return (
    <Card title={title}>
      <Space direction="vertical" style={{ width: "100%" }} size={12}>
        <Space wrap>
          <Input
            allowClear
            style={{ width: 240 }}
            placeholder={actionFilterLabel}
            value={actionFilter}
            onChange={(event) => onActionFilterChange(event.target.value)}
          />
          <Input
            allowClear
            style={{ width: 240 }}
            placeholder={userFilterLabel}
            value={userFilter}
            onChange={(event) => onUserFilterChange(event.target.value)}
          />
          <Button onClick={onSearch}>{searchLabel}</Button>
        </Space>
        <Table rowKey="id" dataSource={rows} columns={columns} loading={loading} size="small" pagination={{ pageSize: 10 }} />
      </Space>
    </Card>
  );
}
