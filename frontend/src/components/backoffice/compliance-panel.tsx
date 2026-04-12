"use client";

import { Alert, Button, Card, Space, Typography } from "antd";

interface CompliancePanelProps {
  title: string;
  description: string;
  dataExportText: string;
  dataDeleteText: string;
  keyRotateText: string;
  onDataExport: () => void;
  onDataDelete: () => void;
  onKeyRotate: () => void;
  canWrite: boolean;
}

export function CompliancePanel({
  title,
  description,
  dataExportText,
  dataDeleteText,
  keyRotateText,
  onDataExport,
  onDataDelete,
  onKeyRotate,
  canWrite,
}: CompliancePanelProps) {
  return (
    <Card title={title}>
      <Space direction="vertical" size={16} style={{ width: "100%" }}>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
          {description}
        </Typography.Paragraph>
        <Alert type="warning" showIcon message="Danger Zone" description="All compliance actions require confirmation and are fully audited." />
        <Space wrap>
          <Button onClick={onDataExport} disabled={!canWrite}>
            {dataExportText}
          </Button>
          <Button danger onClick={onDataDelete} disabled={!canWrite}>
            {dataDeleteText}
          </Button>
          <Button type="primary" danger onClick={onKeyRotate} disabled={!canWrite}>
            {keyRotateText}
          </Button>
        </Space>
      </Space>
    </Card>
  );
}
