"use client";

import { Button, Card, Col, Empty, Input, Row, Select, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";

import type {
  BackofficeContentCollection,
  BackofficeContentDocDTO,
  BackofficeVersionItemDTO,
} from "@/types/backoffice";

const { TextArea } = Input;

interface ContentCenterPanelProps {
  title: string;
  listTitle: string;
  detailTitle: string;
  versionsTitle: string;
  chooseCollection: string;
  createDraftText: string;
  saveDraftText: string;
  publishText: string;
  rollbackText: string;
  previewLabel: string;
  collections: Record<string, string>;
  collection: BackofficeContentCollection;
  onCollectionChange: (collection: BackofficeContentCollection) => void;
  listLoading: boolean;
  items: BackofficeContentDocDTO[];
  selectedDocId: string | null;
  onSelectDoc: (docId: string) => void;
  editorValue: string;
  onEditorValueChange: (value: string) => void;
  versions: BackofficeVersionItemDTO[];
  selectedVersionId: string | null;
  onSelectVersion: (versionId: string) => void;
  onCreateDraft: () => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  onRollback: () => void;
  canWrite: boolean;
}

function toDisplayTime(raw: string | null): string {
  if (!raw) {
    return "-";
  }
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? raw : date.toLocaleString();
}

export function ContentCenterPanel({
  title,
  listTitle,
  detailTitle,
  versionsTitle,
  chooseCollection,
  createDraftText,
  saveDraftText,
  publishText,
  rollbackText,
  previewLabel,
  collections,
  collection,
  onCollectionChange,
  listLoading,
  items,
  selectedDocId,
  onSelectDoc,
  editorValue,
  onEditorValueChange,
  versions,
  selectedVersionId,
  onSelectVersion,
  onCreateDraft,
  onSaveDraft,
  onPublish,
  onRollback,
  canWrite,
}: ContentCenterPanelProps) {
  const contentColumns: ColumnsType<BackofficeContentDocDTO> = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: 110,
      render: (value: string) => (
        <Typography.Text code ellipsis={{ tooltip: value }} style={{ maxWidth: 84, display: "inline-block" }}>
          {value}
        </Typography.Text>
      ),
    },
    {
      title: "Title",
      dataIndex: "title",
      key: "title",
      width: 280,
      render: (value: string | null) =>
        value ? (
          <Typography.Text ellipsis={{ tooltip: value }} style={{ maxWidth: 260, display: "inline-block" }}>
            {value}
          </Typography.Text>
        ) : (
          "-"
        ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 120,
      render: (value: string | null) => <Tag color={value === "published" ? "green" : "orange"}>{value ?? "-"}</Tag>,
    },
    {
      title: "Updated",
      dataIndex: "updated_at",
      key: "updated_at",
      width: 190,
      render: (value: string | null) => toDisplayTime(value),
    },
  ];

  const versionColumns: ColumnsType<BackofficeVersionItemDTO> = [
    {
      title: "Version ID",
      dataIndex: "id",
      key: "id",
      width: 220,
      render: (value: string) => (
        <Typography.Text code ellipsis={{ tooltip: value }} style={{ maxWidth: 200, display: "inline-block" }}>
          {value}
        </Typography.Text>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 120,
      render: (value: string | null) => <Tag>{value ?? "-"}</Tag>,
    },
    {
      title: "Updated",
      dataIndex: "updated_at",
      key: "updated_at",
      width: 210,
      render: (value: string | null) => toDisplayTime(value),
    },
  ];

  return (
    <div className="space-y-4" data-testid="backoffice-content-panel">
      <Card title={title}>
        <Space direction="vertical" style={{ width: "100%" }} size={16}>
          <Space wrap>
            <Typography.Text>{chooseCollection}</Typography.Text>
            <Select
              data-testid="backoffice-content-collection-select"
              aria-label="backoffice-content-collection-select"
              value={collection}
              style={{ minWidth: 220 }}
              options={Object.entries(collections).map(([value, label]) => ({ value, label }))}
              onChange={(value: BackofficeContentCollection) => onCollectionChange(value)}
            />
            {canWrite ? (
              <Button data-testid="backoffice-content-create-draft" type="primary" onClick={onCreateDraft}>
                {createDraftText}
              </Button>
            ) : null}
          </Space>
        </Space>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={11}>
          <Card title={listTitle}>
            <Table
              data-testid="backoffice-content-table"
              rowKey="id"
              dataSource={items}
              columns={contentColumns}
              loading={listLoading}
              size="small"
              pagination={false}
              tableLayout="fixed"
              scroll={{ x: 760 }}
              rowSelection={{
                type: "radio",
                columnWidth: 48,
                selectedRowKeys: selectedDocId ? [selectedDocId] : [],
                onChange: (keys) => {
                  const next = keys[0];
                  if (typeof next === "string") {
                    onSelectDoc(next);
                  }
                },
              }}
              onRow={(record) => ({
                onClick: () => onSelectDoc(record.id),
              })}
            />
          </Card>
        </Col>

        <Col xs={24} xl={13}>
          <Card title={detailTitle}>
            {selectedDocId ? (
              <Space direction="vertical" style={{ width: "100%" }} size={12}>
                <Typography.Text type="secondary">{previewLabel}</Typography.Text>
                <TextArea
                  data-testid="backoffice-content-editor"
                  value={editorValue}
                  autoSize={{ minRows: 12, maxRows: 26 }}
                  onChange={(event) => onEditorValueChange(event.target.value)}
                />
                <Space wrap>
                  <Button data-testid="backoffice-content-save-draft" onClick={onSaveDraft} disabled={!canWrite}>
                    {saveDraftText}
                  </Button>
                  <Button data-testid="backoffice-content-publish" type="primary" onClick={onPublish} disabled={!canWrite}>
                    {publishText}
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
          <Space direction="vertical" style={{ width: "100%" }} size={12}>
            <Select
              data-testid="backoffice-content-version-select"
              aria-label="backoffice-content-version-select"
              placeholder="Select version"
              value={selectedVersionId ?? undefined}
              onChange={(value: string) => onSelectVersion(value)}
              options={versions.map((version) => ({ value: version.id, label: `${version.id} (${version.status ?? "-"})` }))}
            />
            <Button
              data-testid="backoffice-content-rollback"
              danger
              onClick={onRollback}
              disabled={!canWrite || !selectedVersionId || !selectedDocId}
            >
              {rollbackText}
            </Button>
            <Table
              data-testid="backoffice-content-versions-table"
              rowKey="id"
              dataSource={versions}
              columns={versionColumns}
              pagination={false}
              size="small"
              tableLayout="fixed"
              scroll={{ x: 700 }}
            />
          </Space>
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
        )}
      </Card>
    </div>
  );
}
