"use client";

import { Card, Col, Descriptions, Empty, Row, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";

import type { MetricsDashboardDTO } from "@/types/metrics";

interface GrowthBillingPanelProps {
  title: string;
  subscriptionTitle: string;
  creditLedgerTitle: string;
  usageEventsTitle: string;
  data: MetricsDashboardDTO | null;
}

interface LedgerRow {
  id: string;
  user_id: string;
  delta: number;
  balance_after: number;
  reason: string;
  source_ref: string;
  created_at: string;
}

interface UsageRow {
  id: string;
  user_id: string;
  tool_id: string;
  provider: string;
  model: string;
  cost: number;
  status: string;
  request_id: string;
  created_at: string;
}

function toDate(raw: string): string {
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? raw : date.toLocaleString();
}

function asString(value: unknown): string {
  if (value === null || value === undefined) {
    return "-";
  }
  if (typeof value === "string") {
    return value;
  }
  return String(value);
}

function toNumber(value: unknown): number {
  if (typeof value === "number") {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function toLedgerRows(rows: Array<Record<string, unknown>>): LedgerRow[] {
  return rows.map((row, index) => ({
    id: asString(row.id ?? `ledger-${index}`),
    user_id: asString(row.user_id),
    delta: toNumber(row.delta),
    balance_after: toNumber(row.balance_after),
    reason: asString(row.reason),
    source_ref: asString(row.source_ref),
    created_at: asString(row.created_at),
  }));
}

function toUsageRows(rows: Array<Record<string, unknown>>): UsageRow[] {
  return rows.map((row, index) => ({
    id: asString(row.id ?? `usage-${index}`),
    user_id: asString(row.user_id),
    tool_id: asString(row.tool_id),
    provider: asString(row.provider),
    model: asString(row.model),
    cost: toNumber(row.cost),
    status: asString(row.status),
    request_id: asString(row.request_id),
    created_at: asString(row.created_at),
  }));
}

export function GrowthBillingPanel({
  title,
  subscriptionTitle,
  creditLedgerTitle,
  usageEventsTitle,
  data,
}: GrowthBillingPanelProps) {
  if (!data) {
    return <Empty />;
  }

  const ledgerRows = toLedgerRows(data.recent_credit_ledger);
  const usageRows = toUsageRows(data.recent_usage);

  const ledgerColumns: ColumnsType<LedgerRow> = [
    { title: "ID", dataIndex: "id", key: "id", width: 180, render: (value: string) => <Typography.Text code>{value}</Typography.Text> },
    { title: "User", dataIndex: "user_id", key: "user_id", width: 180 },
    { title: "Delta", dataIndex: "delta", key: "delta", width: 100 },
    { title: "Balance", dataIndex: "balance_after", key: "balance_after", width: 120 },
    { title: "Reason", dataIndex: "reason", key: "reason", width: 160 },
    { title: "Time", dataIndex: "created_at", key: "created_at", render: (value: string) => toDate(value) },
  ];

  const usageColumns: ColumnsType<UsageRow> = [
    { title: "ID", dataIndex: "id", key: "id", width: 180, render: (value: string) => <Typography.Text code>{value}</Typography.Text> },
    { title: "Tool", dataIndex: "tool_id", key: "tool_id", width: 140 },
    { title: "Provider", dataIndex: "provider", key: "provider", width: 120 },
    { title: "Model", dataIndex: "model", key: "model", width: 180 },
    { title: "Cost", dataIndex: "cost", key: "cost", width: 100 },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 100,
      render: (value: string) => <Tag color={value === "success" ? "green" : "orange"}>{value}</Tag>,
    },
    { title: "Time", dataIndex: "created_at", key: "created_at", render: (value: string) => toDate(value) },
  ];

  return (
    <div className="space-y-4">
      <Card title={title}>
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12} xl={6}>
            <Card size="small">
              <Typography.Text type="secondary">Registered</Typography.Text>
              <Typography.Title level={3} style={{ marginBottom: 0, marginTop: 8 }}>
                {data.funnel.registered}
              </Typography.Title>
            </Card>
          </Col>
          <Col xs={24} md={12} xl={6}>
            <Card size="small">
              <Typography.Text type="secondary">Paid</Typography.Text>
              <Typography.Title level={3} style={{ marginBottom: 0, marginTop: 8 }}>
                {data.funnel.paid}
              </Typography.Title>
            </Card>
          </Col>
          <Col xs={24} md={12} xl={6}>
            <Card size="small">
              <Typography.Text type="secondary">D7 Retention</Typography.Text>
              <Typography.Title level={3} style={{ marginBottom: 0, marginTop: 8 }}>
                {`${(data.retention.day_7 * 100).toFixed(2)}%`}
              </Typography.Title>
            </Card>
          </Col>
          <Col xs={24} md={12} xl={6}>
            <Card size="small">
              <Typography.Text type="secondary">Success Rate</Typography.Text>
              <Typography.Title level={3} style={{ marginBottom: 0, marginTop: 8 }}>
                {`${(data.cost.success_rate * 100).toFixed(2)}%`}
              </Typography.Title>
            </Card>
          </Col>
        </Row>
      </Card>

      <Card title={subscriptionTitle}>
        <Descriptions column={2} size="small" bordered>
          {Object.entries(data.subscription).map(([key, value]) => (
            <Descriptions.Item key={key} label={key}>
              {asString(value)}
            </Descriptions.Item>
          ))}
          <Descriptions.Item label="total_cost">{data.cost.total_cost}</Descriptions.Item>
          <Descriptions.Item label="avg_cost_per_success">{data.cost.average_cost_per_success}</Descriptions.Item>
          <Descriptions.Item label="retention_d1">{`${(data.retention.day_1 * 100).toFixed(2)}%`}</Descriptions.Item>
          <Descriptions.Item label="retention_d30">{`${(data.retention.day_30 * 100).toFixed(2)}%`}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title={creditLedgerTitle}>
        <Table rowKey="id" dataSource={ledgerRows} columns={ledgerColumns} pagination={{ pageSize: 8 }} size="small" />
      </Card>

      <Card title={usageEventsTitle}>
        <Table rowKey="id" dataSource={usageRows} columns={usageColumns} pagination={{ pageSize: 8 }} size="small" />
      </Card>
    </div>
  );
}
