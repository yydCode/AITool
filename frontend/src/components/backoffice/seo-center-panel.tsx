"use client";

import { Alert, Button, Card, Col, Empty, Input, Row, Select, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";

import type { BackofficeSeoEntryDTO, BackofficeSeoValidationIssueDTO, BackofficeSeoVersionItemDTO } from "@/types/backoffice";

const { TextArea } = Input;

interface SeoCenterPanelProps {
  title: string;
  description: string;
  listTitle: string;
  detailTitle: string;
  versionsTitle: string;
  emptyHint: string;
  validateLabel: string;
  bootstrapLabel: string;
  createEntryLabel: string;
  saveDraftLabel: string;
  publishLabel: string;
  rollbackLabel: string;
  refreshLabel: string;
  loading: boolean;
  items: BackofficeSeoEntryDTO[];
  selectedEntryId: string | null;
  onSelectEntry: (entryId: string) => void;
  editorValue: string;
  onEditorValueChange: (value: string) => void;
  versions: BackofficeSeoVersionItemDTO[];
  selectedVersionId: string | null;
  onSelectVersion: (versionId: string) => void;
  validationIssues: BackofficeSeoValidationIssueDTO[];
  canWrite: boolean;
  onRefresh: () => void;
  onBootstrap: () => void;
  onCreateEntry: () => void;
  onValidate: () => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  onRollback: () => void;
}

function toDisplayTime(raw: string): string {
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? raw : date.toLocaleString();
}

export function SeoCenterPanel({
  title,
  description,
  listTitle,
  detailTitle,
  versionsTitle,
  emptyHint,
  validateLabel,
  bootstrapLabel,
  createEntryLabel,
  saveDraftLabel,
  publishLabel,
  rollbackLabel,
  refreshLabel,
  loading,
  items,
  selectedEntryId,
  onSelectEntry,
  editorValue,
  onEditorValueChange,
  versions,
  selectedVersionId,
  onSelectVersion,
  validationIssues,
  canWrite,
  onRefresh,
  onBootstrap,
  onCreateEntry,
  onValidate,
  onSaveDraft,
  onPublish,
  onRollback,
}: SeoCenterPanelProps) {
  const columns: ColumnsType<BackofficeSeoEntryDTO> = [
    {
      title: "Entity",
      key: "entity",
      width: 260,
      render: (_: unknown, row) => {
        const value = `${row.entity_type}:${row.entity_id}`;
        return (
          <Typography.Text ellipsis={{ tooltip: value }} style={{ maxWidth: 240, display: "inline-block" }}>
            {value}
          </Typography.Text>
        );
      },
    },
    {
      title: "Locale",
      dataIndex: "locale",
      key: "locale",
      width: 100,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 120,
      render: (value: string) => <Tag color={value === "published" ? "green" : "orange"}>{value}</Tag>,
    },
    {
      title: "Title",
      dataIndex: "meta_title",
      key: "meta_title",
      width: 240,
      render: (value: string) => (
        <Typography.Text ellipsis={{ tooltip: value }} style={{ maxWidth: 220, display: "inline-block" }}>
          {value}
        </Typography.Text>
      ),
    },
    {
      title: "Updated",
      dataIndex: "created_at",
      key: "created_at",
      width: 190,
      render: (value: string) => toDisplayTime(value),
    },
  ];

  const versionOptions = versions.map((item) => ({
    value: item.id,
    label: `v${item.version} / ${item.locale}`,
  }));

  return (
    <div className="space-y-4" data-testid="backoffice-seo-panel">
      <Card title={title}>
        <Space direction="vertical" style={{ width: "100%" }}>
          <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
            {description}
          </Typography.Paragraph>
          <Space wrap>
            <Button onClick={onRefresh}>{refreshLabel}</Button>
            <Button onClick={onBootstrap} disabled={!canWrite}>
              {bootstrapLabel}
            </Button>
            <Button type="primary" onClick={onCreateEntry} disabled={!canWrite}>
              {createEntryLabel}
            </Button>
          </Space>
        </Space>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={11}>
          <Card title={listTitle}>
            {items.length === 0 ? (
              <Alert type="info" showIcon style={{ marginBottom: 12 }} message={emptyHint} />
            ) : null}
            <Table
              rowKey="id"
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
                selectedRowKeys: selectedEntryId ? [selectedEntryId] : [],
                onChange: (keys) => {
                  const next = keys[0];
                  if (typeof next === "string") {
                    onSelectEntry(next);
                  }
                },
              }}
              onRow={(row) => ({
                onClick: () => onSelectEntry(row.id),
              })}
            />
          </Card>
        </Col>
        <Col xs={24} xl={13}>
          <Card title={detailTitle}>
            {selectedEntryId ? (
              <Space direction="vertical" size={12} style={{ width: "100%" }}>
                <TextArea
                  data-testid="backoffice-seo-editor"
                  value={editorValue}
                  autoSize={{ minRows: 14, maxRows: 28 }}
                  onChange={(event) => onEditorValueChange(event.target.value)}
                />
                <Space wrap>
                  <Button onClick={onValidate}>{validateLabel}</Button>
                  <Button onClick={onSaveDraft} disabled={!canWrite}>
                    {saveDraftLabel}
                  </Button>
                  <Button type="primary" onClick={onPublish} disabled={!canWrite}>
                    {publishLabel}
                  </Button>
                </Space>
                {validationIssues.length > 0 ? (
                  <Alert
                    type={validationIssues.some((item) => item.level === "error") ? "error" : "warning"}
                    showIcon
                    message="SEO Validation"
                    description={
                      <ul className="mb-0 list-disc pl-4">
                        {validationIssues.map((item) => (
                          <li key={`${item.code}-${item.field}`}>{`${item.code} (${item.field}): ${item.message}`}</li>
                        ))}
                      </ul>
                    }
                  />
                ) : null}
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
              data-testid="backoffice-seo-version-select"
              aria-label="backoffice-seo-version-select"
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
