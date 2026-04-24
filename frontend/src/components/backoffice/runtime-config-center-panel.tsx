"use client";

import { Button, Card, Col, Empty, Input, Row, Select, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";

import type { BackofficeRuntimeConfigDTO, BackofficeRuntimeConfigVersionItemDTO } from "@/types/backoffice";

const { TextArea } = Input;

interface RuntimeConfigCenterPanelProps {
  title: string;
  description: string;
  listTitle: string;
  detailTitle: string;
  versionsTitle: string;
  saveLabel: string;
  publishLabel: string;
  rollbackLabel: string;
  refreshLabel: string;
  loading: boolean;
  items: BackofficeRuntimeConfigDTO[];
  selectedToolSlug: string | null;
  onSelectToolSlug: (toolSlug: string) => void;
  editorValue: string;
  onEditorValueChange: (value: string) => void;
  versions: BackofficeRuntimeConfigVersionItemDTO[];
  selectedVersionId: string | null;
  onSelectVersion: (versionId: string) => void;
  canWrite: boolean;
  onRefresh: () => void;
  onSave: () => void;
  onPublish: () => void;
  onRollback: () => void;
}

function toDisplayTime(raw: string | null): string {
  if (!raw) {
    return "-";
  }
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? raw : date.toLocaleString();
}

export function RuntimeConfigCenterPanel({
  title,
  description,
  listTitle,
  detailTitle,
  versionsTitle,
  saveLabel,
  publishLabel,
  rollbackLabel,
  refreshLabel,
  loading,
  items,
  selectedToolSlug,
  onSelectToolSlug,
  editorValue,
  onEditorValueChange,
  versions,
  selectedVersionId,
  onSelectVersion,
  canWrite,
  onRefresh,
  onSave,
  onPublish,
  onRollback,
}: RuntimeConfigCenterPanelProps) {
  const columns: ColumnsType<BackofficeRuntimeConfigDTO> = [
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
      title: "Provider",
      key: "provider",
      width: 270,
      render: (_: unknown, row) => {
        const value = `${row.primary_provider} / ${row.primary_model}`;
        return (
          <Typography.Text ellipsis={{ tooltip: value }} style={{ maxWidth: 250, display: "inline-block" }}>
            {value}
          </Typography.Text>
        );
      },
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 120,
      render: (value: string) => <Tag color={value === "published" ? "green" : "orange"}>{value}</Tag>,
    },
    {
      title: "Published",
      dataIndex: "published_at",
      key: "published_at",
      width: 190,
      render: (value: string | null) => toDisplayTime(value),
    },
  ];

  const versionOptions = versions.map((item) => ({
    value: item.id,
    label: `v${item.version}`,
  }));

  return (
    <div className="space-y-4" data-testid="backoffice-runtime-config-panel">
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
                  data-testid="backoffice-runtime-config-editor"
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
                </Space>
              </Space>
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </Card>
        </Col>
      </Row>

      <Card title={versionsTitle}>
        {versions.length > 0 ? (
          <Space direction="vertical" style={{ width: "100%" }}>
            <Select
              data-testid="backoffice-runtime-version-select"
              aria-label="backoffice-runtime-version-select"
              value={selectedVersionId ?? undefined}
              options={versionOptions}
              onChange={(value: string) => onSelectVersion(value)}
            />
            <Button danger onClick={onRollback} disabled={!canWrite || !selectedVersionId}>
              {rollbackLabel}
            </Button>
          </Space>
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
        )}
      </Card>
    </div>
  );
}
