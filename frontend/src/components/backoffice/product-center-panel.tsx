"use client";

import { Button, Card, Col, Empty, Input, Row, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";

import type { BackofficeProductCatalogDTO } from "@/types/backoffice";

const { TextArea } = Input;

interface ProductCenterPanelProps {
  title: string;
  description: string;
  listTitle: string;
  detailTitle: string;
  saveLabel: string;
  publishLabel: string;
  reorderLabel: string;
  refreshLabel: string;
  loading: boolean;
  items: BackofficeProductCatalogDTO[];
  selectedToolSlug: string | null;
  onSelectToolSlug: (toolSlug: string) => void;
  editorValue: string;
  onEditorValueChange: (value: string) => void;
  canWrite: boolean;
  onRefresh: () => void;
  onSave: () => void;
  onPublish: () => void;
  onReorder: () => void;
}

function toDisplayTime(raw: string | null): string {
  if (!raw) {
    return "-";
  }
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? raw : date.toLocaleString();
}

export function ProductCenterPanel({
  title,
  description,
  listTitle,
  detailTitle,
  saveLabel,
  publishLabel,
  reorderLabel,
  refreshLabel,
  loading,
  items,
  selectedToolSlug,
  onSelectToolSlug,
  editorValue,
  onEditorValueChange,
  canWrite,
  onRefresh,
  onSave,
  onPublish,
  onReorder,
}: ProductCenterPanelProps) {
  const columns: ColumnsType<BackofficeProductCatalogDTO> = [
    {
      title: "Tool",
      dataIndex: "tool_slug",
      key: "tool_slug",
      width: 220,
      render: (value: string) => (
        <Typography.Text ellipsis={{ tooltip: value }} style={{ maxWidth: 200, display: "inline-block" }}>
          {value}
        </Typography.Text>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 130,
      render: (value: string) => <Tag color={value === "published" ? "green" : "orange"}>{value}</Tag>,
    },
    {
      title: "Order",
      dataIndex: "sort_order",
      key: "sort_order",
      width: 90,
    },
    {
      title: "Entry",
      dataIndex: "entry_strategy",
      key: "entry_strategy",
      width: 160,
      render: (value: string | null) =>
        value ? (
          <Typography.Text ellipsis={{ tooltip: value }} style={{ maxWidth: 140, display: "inline-block" }}>
            {value}
          </Typography.Text>
        ) : (
          "-"
        ),
    },
    {
      title: "Published",
      dataIndex: "published_at",
      key: "published_at",
      width: 190,
      render: (value: string | null) => toDisplayTime(value),
    },
  ];

  return (
    <div className="space-y-4" data-testid="backoffice-products-panel">
      <Card title={title}>
        <Space direction="vertical" style={{ width: "100%" }}>
          <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
            {description}
          </Typography.Paragraph>
          <Button onClick={onRefresh}>{refreshLabel}</Button>
        </Space>
      </Card>
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={11}>
          <Card title={listTitle}>
            <Table
              rowKey="tool_slug"
              dataSource={items}
              columns={columns}
              loading={loading}
              size="small"
              pagination={false}
              tableLayout="fixed"
              scroll={{ x: 860 }}
              rowSelection={{
                type: "radio",
                columnWidth: 48,
                selectedRowKeys: selectedToolSlug ? [selectedToolSlug] : [],
                onChange: (keys) => {
                  const next = keys[0];
                  if (typeof next === "string") {
                    onSelectToolSlug(next);
                  }
                },
              }}
              onRow={(row) => ({
                onClick: () => onSelectToolSlug(row.tool_slug),
              })}
            />
          </Card>
        </Col>
        <Col xs={24} xl={13}>
          <Card title={detailTitle}>
            {selectedToolSlug ? (
              <Space direction="vertical" style={{ width: "100%" }}>
                <TextArea
                  data-testid="backoffice-products-editor"
                  value={editorValue}
                  autoSize={{ minRows: 12, maxRows: 24 }}
                  onChange={(event) => onEditorValueChange(event.target.value)}
                />
                <Space wrap>
                  <Button onClick={onSave} disabled={!canWrite}>
                    {saveLabel}
                  </Button>
                  <Button type="primary" onClick={onPublish} disabled={!canWrite}>
                    {publishLabel}
                  </Button>
                  <Button onClick={onReorder} disabled={!canWrite}>
                    {reorderLabel}
                  </Button>
                </Space>
              </Space>
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
