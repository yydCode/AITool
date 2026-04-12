"use client";

import { Button, Card, Empty, Input, Space, Typography } from "antd";

const { TextArea } = Input;

interface OpsConfigPanelProps {
  title: string;
  description: string;
  saveDraftText: string;
  publishText: string;
  editorValue: string;
  onEditorValueChange: (value: string) => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  canWrite: boolean;
  ready: boolean;
}

export function OpsConfigPanel({
  title,
  description,
  saveDraftText,
  publishText,
  editorValue,
  onEditorValueChange,
  onSaveDraft,
  onPublish,
  canWrite,
  ready,
}: OpsConfigPanelProps) {
  return (
    <Card title={title} data-testid="backoffice-ops-panel">
      {ready ? (
        <Space direction="vertical" size={16} style={{ width: "100%" }}>
          <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
            {description}
          </Typography.Paragraph>
          <TextArea
            data-testid="backoffice-ops-editor"
            value={editorValue}
            autoSize={{ minRows: 18, maxRows: 30 }}
            onChange={(event) => onEditorValueChange(event.target.value)}
          />
          <Space>
            <Button data-testid="backoffice-ops-save-draft" onClick={onSaveDraft} disabled={!canWrite}>
              {saveDraftText}
            </Button>
            <Button data-testid="backoffice-ops-publish" type="primary" onClick={onPublish} disabled={!canWrite}>
              {publishText}
            </Button>
          </Space>
        </Space>
      ) : (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
      )}
    </Card>
  );
}
