"use client";

import { Card, Col, Empty, Row, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";

import type { BackofficeOverviewDTO, BackofficeRecentAuditItemDTO } from "@/types/backoffice";

interface OverviewPanelProps {
  titleMap: {
    registered: string;
    activated: string;
    paid: string;
    repurchased: string;
    recentAuditTitle: string;
  };
  data: BackofficeOverviewDTO | null;
}

function toDisplayTime(raw: string): string {
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? raw : date.toLocaleString();
}

export function OverviewPanel({ titleMap, data }: OverviewPanelProps) {
  if (!data) {
    return <Empty />;
  }

  const columns: ColumnsType<BackofficeRecentAuditItemDTO> = [
    {
      title: "Action",
      dataIndex: "action",
      key: "action",
      render: (value: string) => <Tag color="blue">{value}</Tag>,
    },
    {
      title: "Resource",
      dataIndex: "resource_type",
      key: "resource_type",
      render: (_: string, row) => `${row.resource_type}:${row.resource_id ?? "-"}`,
    },
    {
      title: "User",
      dataIndex: "user_id",
      key: "user_id",
      render: (value: string | null) => value ?? "-",
    },
    {
      title: "Time",
      dataIndex: "created_at",
      key: "created_at",
      render: (value: string) => toDisplayTime(value),
    },
  ];

  return (
    <div className="space-y-4">
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12} xl={6}>
          <Card>
            <Typography.Text type="secondary">{titleMap.registered}</Typography.Text>
            <Typography.Title level={2} style={{ marginTop: 8, marginBottom: 0 }}>
              {data.metrics.registered}
            </Typography.Title>
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card>
            <Typography.Text type="secondary">{titleMap.activated}</Typography.Text>
            <Typography.Title level={2} style={{ marginTop: 8, marginBottom: 0 }}>
              {data.metrics.activated}
            </Typography.Title>
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card>
            <Typography.Text type="secondary">{titleMap.paid}</Typography.Text>
            <Typography.Title level={2} style={{ marginTop: 8, marginBottom: 0 }}>
              {data.metrics.paid}
            </Typography.Title>
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card>
            <Typography.Text type="secondary">{titleMap.repurchased}</Typography.Text>
            <Typography.Title level={2} style={{ marginTop: 8, marginBottom: 0 }}>
              {data.metrics.repurchased}
            </Typography.Title>
          </Card>
        </Col>
      </Row>

      <Card title={titleMap.recentAuditTitle}>
        <Table rowKey="id" dataSource={data.recent_audits} columns={columns} pagination={false} size="small" />
      </Card>
    </div>
  );
}
