"use client";

import {
  AuditOutlined,
  FileTextOutlined,
  FundProjectionScreenOutlined,
  HomeOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Refine } from "@refinedev/core";
import {
  Alert,
  App,
  Button,
  ConfigProvider,
  Empty,
  Layout,
  Menu,
  Modal,
  Select,
  Skeleton,
  Space,
  Spin,
  Typography,
} from "antd";
import type { MenuProps } from "antd";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { getBackofficeCopy } from "@/components/backoffice/backoffice-copy";
import {
  canReadModule,
  canWriteModule,
  listVisibleModules,
  resolveBackofficeRole,
  type BackofficeModuleKey,
} from "@/components/backoffice/backoffice-role";
import { AccessControlPanel } from "@/components/backoffice/access-control-panel";
import { AuditCenterPanel } from "@/components/backoffice/audit-center-panel";
import { CompliancePanel } from "@/components/backoffice/compliance-panel";
import { ContentCenterPanel } from "@/components/backoffice/content-center-panel";
import { GrowthBillingPanel } from "@/components/backoffice/growth-billing-panel";
import { OpsConfigPanel } from "@/components/backoffice/ops-config-panel";
import { OverviewPanel } from "@/components/backoffice/overview-panel";
import { useAdminAuth } from "@/hooks/use-admin-auth";
import { enabledLocales, getLocaleDefinition } from "@/i18n/locales";
import { localizePath } from "@/lib/i18n";
import {
  createBackofficeComplianceTicket,
  fetchBackofficeOpsConfig,
  fetchBackofficeOverview,
  getBackofficeContentDoc,
  listBackofficeAccessUsers,
  listBackofficeAuditLogs,
  listBackofficeContent,
  listBackofficeVersions,
  publishBackofficeContent,
  rollbackBackofficeContent,
  saveBackofficeContentDraft,
  saveBackofficeOpsConfig,
  updateBackofficeAccessUser,
} from "@/services/backoffice";
import { fetchMetricsDashboard } from "@/services/metrics";
import type {
  BackofficeAccessListDTO,
  BackofficeAuditListDTO,
  BackofficeContentCollection,
  BackofficeContentDocDTO,
  BackofficeEnvelope,
  BackofficeOverviewDTO,
  BackofficeRole,
  BackofficeVersionItemDTO,
} from "@/types/backoffice";
import type { MetricsDashboardDTO } from "@/types/metrics";
import type { Locale } from "@/types/marketing";

const { Header, Sider, Content } = Layout;

interface BackofficeConsoleProps {
  locale: Locale;
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "request failed";
}

function parseEditorJson(value: string): Record<string, unknown> {
  const parsed = JSON.parse(value) as unknown;
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("JSON payload must be an object");
  }
  return parsed as Record<string, unknown>;
}

function normalizeRole(role: BackofficeRole | null, cmsRole: string): BackofficeRole {
  if (role) {
    return role;
  }
  return resolveBackofficeRole(cmsRole);
}

function moduleIcon(module: BackofficeModuleKey): ReactNode {
  if (module === "overview") {
    return <HomeOutlined />;
  }
  if (module === "content") {
    return <FileTextOutlined />;
  }
  if (module === "ops") {
    return <SettingOutlined />;
  }
  if (module === "billing") {
    return <FundProjectionScreenOutlined />;
  }
  if (module === "compliance") {
    return <SafetyCertificateOutlined />;
  }
  if (module === "audit") {
    return <AuditOutlined />;
  }
  return <TeamOutlined />;
}

function isBackofficeModuleKey(value: string): value is BackofficeModuleKey {
  return ["overview", "content", "ops", "billing", "compliance", "audit", "access"].includes(value);
}

export function BackofficeConsole({ locale }: BackofficeConsoleProps) {
  const copy = getBackofficeCopy(locale);
  const { token, profile, logout } = useAdminAuth();
  const [modal, modalContextHolder] = Modal.useModal();
  const { notification, message } = App.useApp();

  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overview, setOverview] = useState<BackofficeOverviewDTO | null>(null);
  const [runtimeRole, setRuntimeRole] = useState<BackofficeRole | null>(null);

  const [activeModule, setActiveModule] = useState<BackofficeModuleKey>("overview");
  const hashBootstrappedRef = useRef(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [actionRunning, setActionRunning] = useState(false);

  const [contentCollection, setContentCollection] = useState<BackofficeContentCollection>("home-pages");
  const [contentListLoading, setContentListLoading] = useState(false);
  const [contentItems, setContentItems] = useState<BackofficeContentDocDTO[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [contentEditorValue, setContentEditorValue] = useState<string>("{}");
  const [contentVersions, setContentVersions] = useState<BackofficeVersionItemDTO[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);

  const [opsReady, setOpsReady] = useState(false);
  const [opsEditorValue, setOpsEditorValue] = useState<string>("{}");

  const [billingData, setBillingData] = useState<MetricsDashboardDTO | null>(null);

  const [auditLoading, setAuditLoading] = useState(false);
  const [auditData, setAuditData] = useState<BackofficeAuditListDTO | null>(null);
  const [auditActionFilter, setAuditActionFilter] = useState("");
  const [auditUserFilter, setAuditUserFilter] = useState("");

  const [accessLoading, setAccessLoading] = useState(false);
  const [accessData, setAccessData] = useState<BackofficeAccessListDTO | null>(null);
  const [accessKeyword, setAccessKeyword] = useState("");
  const [accessDrafts, setAccessDrafts] = useState<Record<string, { role: BackofficeRole; backoffice_enabled: boolean }>>({});

  const role = normalizeRole(runtimeRole, profile?.role ?? "editor");
  const visibleModules = listVisibleModules(role);

  const menuItems = useMemo<MenuProps["items"]>(
    () =>
      visibleModules.map((module) => ({
        key: module,
        icon: moduleIcon(module),
        label: <span data-testid={`backoffice-menu-${module}`}>{copy.menu[module]}</span>,
      })),
    [copy.menu, visibleModules],
  );

  useEffect(() => {
    const fallbackModule = visibleModules[0] ?? "overview";
    if (!visibleModules.includes(activeModule) && activeModule !== fallbackModule) {
      setActiveModule(fallbackModule);
    }
  }, [activeModule, visibleModules]);

  useEffect(() => {
    if (hashBootstrappedRef.current || typeof window === "undefined") {
      return;
    }
    hashBootstrappedRef.current = true;
    const hashModule = window.location.hash.replace("#", "").trim();
    if (!isBackofficeModuleKey(hashModule)) {
      return;
    }
    if (!visibleModules.includes(hashModule)) {
      return;
    }
    setActiveModule(hashModule);
  }, [visibleModules]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const url = new URL(window.location.href);
    const targetHash = `#${activeModule}`;
    if (url.hash === targetHash) {
      return;
    }
    url.hash = activeModule;
    window.history.replaceState({}, "", url.toString());
  }, [activeModule]);

  const runConfirmedWriteAction = useCallback(
    async <TData,>(params: {
      title: string;
      preview: Record<string, unknown>;
      dangerous?: boolean;
      execute: () => Promise<BackofficeEnvelope<TData>>;
      onSuccess?: (envelope: BackofficeEnvelope<TData>) => Promise<void>;
    }) => {
      await new Promise<void>((resolve) => {
        modal.confirm({
          title: `${copy.writePreviewTitle}: ${params.title}`,
          width: 760,
          okText: copy.confirmLabel,
          cancelText: copy.cancelLabel,
          okButtonProps: params.dangerous ? { danger: true } : undefined,
          content: (
            <pre className="max-h-[320px] overflow-auto rounded-md bg-zinc-950/90 p-3 text-xs text-zinc-100">
              {JSON.stringify(params.preview, null, 2)}
            </pre>
          ),
          onOk: async () => {
            try {
              setActionRunning(true);
              const envelope = await params.execute();
              if (params.onSuccess) {
                await params.onSuccess(envelope);
              }
              notification.success({
                message: copy.writeSuccessTitle,
                description: (
                  <Space direction="vertical" size={2}>
                    <Typography.Text>{`${copy.auditLabel}: ${envelope.meta.audit_ref ?? "-"}`}</Typography.Text>
                    <Typography.Text>{`${copy.requestLabel}: ${envelope.meta.request_id}`}</Typography.Text>
                  </Space>
                ),
              });
              resolve();
            } catch (error) {
              message.error(toErrorMessage(error));
              throw error;
            } finally {
              setActionRunning(false);
            }
          },
          onCancel: () => resolve(),
        });
      });
    },
    [copy.auditLabel, copy.cancelLabel, copy.confirmLabel, copy.requestLabel, copy.writePreviewTitle, copy.writeSuccessTitle, message, modal, notification],
  );

  const loadOverview = useCallback(async () => {
    if (!token) {
      return;
    }
    setOverviewLoading(true);
    setPanelError(null);
    try {
      const response = await fetchBackofficeOverview(token, locale);
      setOverview(response.data);
      setRuntimeRole(response.data.role);
    } catch (error) {
      setPanelError(toErrorMessage(error));
    } finally {
      setOverviewLoading(false);
    }
  }, [locale, token]);

  const loadContentList = useCallback(
    async (collection: BackofficeContentCollection) => {
      if (!token) {
        return;
      }
      setContentListLoading(true);
      setPanelError(null);
      try {
        const response = await listBackofficeContent(token, locale, collection, { page: 1, page_size: 30 });
        setContentItems(response.data.items);

        const firstId = response.data.items[0]?.id ?? null;
        setSelectedDocId(firstId);
      } catch (error) {
        setPanelError(toErrorMessage(error));
      } finally {
        setContentListLoading(false);
      }
    },
    [locale, token],
  );

  const loadContentDetail = useCallback(
    async (docId: string) => {
      if (!token) {
        return;
      }
      setPanelError(null);
      try {
        const docResponse = await getBackofficeContentDoc(token, locale, contentCollection, docId);
        let versionResponse = await listBackofficeVersions(token, locale, contentCollection, docId);
        let versionItems = versionResponse.data.items;

        /**
         * Payload 的版本记录在发布/回滚后存在短暂最终一致性窗口。
         *
         * 如果这里立刻读到空数组, 后台界面会误判成“没有版本历史”, 从而让回滚按钮消失。
         * 因此我们做一个很短的前端重试, 只覆盖刚完成写操作后的抖动窗口, 不改变正常读路径。
         */
        for (let attempt = 0; attempt < 3 && versionItems.length === 0; attempt += 1) {
          await new Promise((resolve) => setTimeout(resolve, 300));
          versionResponse = await listBackofficeVersions(token, locale, contentCollection, docId);
          versionItems = versionResponse.data.items;
        }

        setContentEditorValue(JSON.stringify(docResponse.data.data, null, 2));
        setContentVersions(versionItems);
        setSelectedVersionId(versionItems[0]?.id ?? null);
      } catch (error) {
        setPanelError(toErrorMessage(error));
      }
    },
    [contentCollection, locale, token],
  );

  const loadOpsConfig = useCallback(async () => {
    if (!token) {
      return;
    }
    setPanelError(null);
    try {
      const response = await fetchBackofficeOpsConfig(token, locale);
      setOpsEditorValue(JSON.stringify(response.data.data, null, 2));
      setOpsReady(true);
    } catch (error) {
      setPanelError(toErrorMessage(error));
    }
  }, [locale, token]);

  const loadBilling = useCallback(async () => {
    if (!token) {
      return;
    }
    setPanelError(null);
    try {
      const response = await fetchMetricsDashboard(token, locale);
      setBillingData(response);
    } catch (error) {
      setPanelError(toErrorMessage(error));
    }
  }, [locale, token]);

  const loadAudit = useCallback(async () => {
    if (!token) {
      return;
    }
    setAuditLoading(true);
    setPanelError(null);
    try {
      const response = await listBackofficeAuditLogs(token, locale, {
        page: 1,
        page_size: 40,
        action: auditActionFilter || undefined,
        user_id: auditUserFilter || undefined,
      });
      setAuditData(response.data);
    } catch (error) {
      setPanelError(toErrorMessage(error));
    } finally {
      setAuditLoading(false);
    }
  }, [auditActionFilter, auditUserFilter, locale, token]);

  const loadAccess = useCallback(async () => {
    if (!token) {
      return;
    }
    setAccessLoading(true);
    setPanelError(null);
    try {
      const response = await listBackofficeAccessUsers(token, locale, {
        page: 1,
        page_size: 40,
        keyword: accessKeyword || undefined,
      });
      setAccessData(response.data);
      const nextDrafts: Record<string, { role: BackofficeRole; backoffice_enabled: boolean }> = {};
      for (const row of response.data.items) {
        nextDrafts[row.id] = { role: row.role, backoffice_enabled: row.backoffice_enabled };
      }
      setAccessDrafts(nextDrafts);
    } catch (error) {
      setPanelError(toErrorMessage(error));
    } finally {
      setAccessLoading(false);
    }
  }, [accessKeyword, locale, token]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (!token) {
      return;
    }

    if (activeModule === "content") {
      void loadContentList(contentCollection);
      return;
    }
    if (activeModule === "ops") {
      void loadOpsConfig();
      return;
    }
    if (activeModule === "billing") {
      void loadBilling();
      return;
    }
    if (activeModule === "audit") {
      void loadAudit();
      return;
    }
    if (activeModule === "access") {
      void loadAccess();
    }
  }, [activeModule, contentCollection, loadAccess, loadAudit, loadBilling, loadContentList, loadOpsConfig, token]);

  useEffect(() => {
    if (selectedDocId && activeModule === "content") {
      void loadContentDetail(selectedDocId);
    }
  }, [activeModule, loadContentDetail, selectedDocId]);

  const resources = useMemo(
    () =>
      visibleModules.map((module) => ({
        name: module,
        list: `/backoffice#${module}`,
        meta: { label: copy.menu[module] },
      })),
    [copy.menu, visibleModules],
  );

  const activeCanRead = canReadModule(role, activeModule);

  if (profile && !profile.is_active) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-16">
        <Empty description={copy.noPermissionDescription} />
      </div>
    );
  }

  if (overviewLoading && !overview) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-14">
        <Skeleton active paragraph={{ rows: 8 }} />
      </div>
    );
  }

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#0f172a",
          borderRadius: 12,
        },
      }}
    >
      {modalContextHolder}
      <Refine resources={resources}>
        <Layout data-testid="backoffice-console" style={{ minHeight: "calc(100vh - 48px)" }}>
          <Sider width={240} theme="light" breakpoint="lg" collapsedWidth={0}>
            <div className="px-4 py-5">
              <Typography.Title level={4} style={{ margin: 0 }}>
                {copy.title}
              </Typography.Title>
              <Typography.Text type="secondary">{`${copy.roleLabelPrefix}: ${role}`}</Typography.Text>
            </div>
            <Menu
              mode="inline"
              selectedKeys={[activeModule]}
              items={menuItems}
              onClick={(event) => setActiveModule(event.key as BackofficeModuleKey)}
            />
          </Sider>

          <Layout>
            <Header style={{ background: "#fff", borderBottom: "1px solid #f0f0f0", paddingInline: 20, height: "auto", paddingBlock: 14 }}>
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <Typography.Title level={4} style={{ margin: 0 }}>
                    {copy.menu[activeModule]}
                  </Typography.Title>
                  <Typography.Text type="secondary">{copy.subtitle}</Typography.Text>
                </div>
                <Space>
                  <Typography.Text>{copy.languageLabel}</Typography.Text>
                  <Select
                    data-testid="backoffice-locale-switch"
                    aria-label="backoffice-locale-switch"
                    value={locale}
                    style={{ width: 130 }}
                    options={enabledLocales.map((item) => ({
                      value: item,
                      label: getLocaleDefinition(item)?.label ?? item,
                    }))}
                    onChange={(targetLocale: Locale) => {
                      window.location.href = `${localizePath(targetLocale, "/backoffice")}#${activeModule}`;
                    }}
                  />
                  <Button onClick={() => setActiveModule("overview")}>{copy.menu.overview}</Button>
                  <Button onClick={logout}>{copy.logoutLabel}</Button>
                </Space>
              </div>
            </Header>

            <Content style={{ padding: 20 }}>
              {panelError ? (
                <Alert
                  type="error"
                  showIcon
                  className="mb-4"
                  message={panelError}
                  action={<Button size="small" onClick={() => setPanelError(null)}>{copy.retry}</Button>}
                />
              ) : null}

              {!activeCanRead ? (
                <Empty description={copy.noPermissionTitle} />
              ) : (
                <Spin spinning={actionRunning} tip={copy.loading}>
                  {activeModule === "overview" ? (
                    <OverviewPanel
                      data={overview}
                      titleMap={{
                        registered: copy.overview.metrics.registered,
                        activated: copy.overview.metrics.activated,
                        paid: copy.overview.metrics.paid,
                        repurchased: copy.overview.metrics.repurchased,
                        recentAuditTitle: copy.overview.recentAuditTitle,
                      }}
                    />
                  ) : null}

                  {activeModule === "content" ? (
                    <ContentCenterPanel
                      title={copy.content.title}
                      listTitle={copy.content.listTitle}
                      detailTitle={copy.content.detailTitle}
                      versionsTitle={copy.content.versionsTitle}
                      chooseCollection={copy.content.chooseCollection}
                      createDraftText={copy.content.createDraft}
                      saveDraftText={copy.content.saveDraft}
                      publishText={copy.content.publish}
                      rollbackText={copy.content.rollback}
                      previewLabel={copy.content.previewLabel}
                      collections={copy.collections}
                      collection={contentCollection}
                      onCollectionChange={(value) => {
                        setContentCollection(value);
                        setSelectedDocId(null);
                        setContentEditorValue("{}");
                        setContentVersions([]);
                      }}
                      listLoading={contentListLoading}
                      items={contentItems}
                      selectedDocId={selectedDocId}
                      onSelectDoc={(docId) => setSelectedDocId(docId)}
                      editorValue={contentEditorValue}
                      onEditorValueChange={setContentEditorValue}
                      versions={contentVersions}
                      selectedVersionId={selectedVersionId}
                      onSelectVersion={setSelectedVersionId}
                      canWrite={canWriteModule(role, "content")}
                      onCreateDraft={() => {
                        void (async () => {
                          if (!token) {
                            return;
                          }
                          let payload: Record<string, unknown>;
                          try {
                            payload = parseEditorJson(contentEditorValue);
                          } catch (error) {
                            message.error(toErrorMessage(error));
                            return;
                          }

                          await runConfirmedWriteAction({
                            title: copy.content.createDraft,
                            preview: payload,
                            execute: () => saveBackofficeContentDraft(token, locale, contentCollection, payload),
                            onSuccess: async () => {
                              await loadContentList(contentCollection);
                            },
                          });
                        })();
                      }}
                      onSaveDraft={() => {
                        void (async () => {
                          if (!token || !selectedDocId) {
                            return;
                          }
                          let payload: Record<string, unknown>;
                          try {
                            payload = parseEditorJson(contentEditorValue);
                          } catch (error) {
                            message.error(toErrorMessage(error));
                            return;
                          }

                          await runConfirmedWriteAction({
                            title: copy.content.saveDraft,
                            preview: payload,
                            execute: () =>
                              saveBackofficeContentDraft(token, locale, contentCollection, payload, selectedDocId),
                            onSuccess: async () => {
                              await loadContentDetail(selectedDocId);
                              await loadContentList(contentCollection);
                            },
                          });
                        })();
                      }}
                      onPublish={() => {
                        void (async () => {
                          if (!token || !selectedDocId) {
                            return;
                          }
                          await runConfirmedWriteAction({
                            title: copy.content.publish,
                            preview: { collection: contentCollection, doc_id: selectedDocId },
                            dangerous: true,
                            execute: () => publishBackofficeContent(token, locale, contentCollection, selectedDocId),
                            onSuccess: async () => {
                              await loadContentDetail(selectedDocId);
                              await loadContentList(contentCollection);
                            },
                          });
                        })();
                      }}
                      onRollback={() => {
                        void (async () => {
                          if (!token || !selectedDocId || !selectedVersionId) {
                            return;
                          }

                          const selectedVersion = contentVersions.find((item) => item.id === selectedVersionId);
                          if (!selectedVersion) {
                            message.error("version not found");
                            return;
                          }

                          await runConfirmedWriteAction({
                            title: copy.content.rollback,
                            preview: selectedVersion.version_data,
                            dangerous: true,
                            execute: () =>
                              rollbackBackofficeContent(
                                token,
                                locale,
                                contentCollection,
                                selectedDocId,
                                selectedVersion.version_data,
                              ),
                            onSuccess: async () => {
                              await loadContentDetail(selectedDocId);
                              await loadContentList(contentCollection);
                            },
                          });
                        })();
                      }}
                    />
                  ) : null}

                  {activeModule === "ops" ? (
                    <OpsConfigPanel
                      title={copy.ops.title}
                      description={copy.ops.description}
                      saveDraftText={copy.ops.saveDraft}
                      publishText={copy.ops.publish}
                      ready={opsReady}
                      editorValue={opsEditorValue}
                      onEditorValueChange={setOpsEditorValue}
                      canWrite={canWriteModule(role, "ops")}
                      onSaveDraft={() => {
                        void (async () => {
                          if (!token) {
                            return;
                          }
                          let payload: Record<string, unknown>;
                          try {
                            payload = parseEditorJson(opsEditorValue);
                          } catch (error) {
                            message.error(toErrorMessage(error));
                            return;
                          }

                          await runConfirmedWriteAction({
                            title: copy.ops.saveDraft,
                            preview: payload,
                            execute: () => saveBackofficeOpsConfig(token, locale, payload, false),
                            onSuccess: async () => {
                              await loadOpsConfig();
                            },
                          });
                        })();
                      }}
                      onPublish={() => {
                        void (async () => {
                          if (!token) {
                            return;
                          }
                          let payload: Record<string, unknown>;
                          try {
                            payload = parseEditorJson(opsEditorValue);
                          } catch (error) {
                            message.error(toErrorMessage(error));
                            return;
                          }

                          await runConfirmedWriteAction({
                            title: copy.ops.publish,
                            preview: payload,
                            dangerous: true,
                            execute: () => saveBackofficeOpsConfig(token, locale, payload, true),
                            onSuccess: async () => {
                              await loadOpsConfig();
                            },
                          });
                        })();
                      }}
                    />
                  ) : null}

                  {activeModule === "billing" ? (
                    <GrowthBillingPanel
                      title={copy.billing.title}
                      subscriptionTitle={copy.billing.subscription}
                      creditLedgerTitle={copy.billing.creditLedger}
                      usageEventsTitle={copy.billing.usageEvents}
                      data={billingData}
                    />
                  ) : null}

                  {activeModule === "compliance" ? (
                    <CompliancePanel
                      title={copy.compliance.title}
                      description={copy.compliance.description}
                      dataExportText={copy.compliance.dataExport}
                      dataDeleteText={copy.compliance.dataDelete}
                      keyRotateText={copy.compliance.keyRotate}
                      canWrite={canWriteModule(role, "compliance")}
                      onDataExport={() => {
                        void (async () => {
                          if (!token) {
                            return;
                          }
                          await runConfirmedWriteAction({
                            title: copy.compliance.dataExport,
                            preview: { action: "data_export" },
                            dangerous: true,
                            execute: () => createBackofficeComplianceTicket(token, locale, "data_export"),
                          });
                        })();
                      }}
                      onDataDelete={() => {
                        void (async () => {
                          if (!token) {
                            return;
                          }
                          await runConfirmedWriteAction({
                            title: copy.compliance.dataDelete,
                            preview: { action: "data_delete" },
                            dangerous: true,
                            execute: () => createBackofficeComplianceTicket(token, locale, "data_delete"),
                          });
                        })();
                      }}
                      onKeyRotate={() => {
                        void (async () => {
                          if (!token) {
                            return;
                          }
                          await runConfirmedWriteAction({
                            title: copy.compliance.keyRotate,
                            preview: { action: "key_rotate" },
                            dangerous: true,
                            execute: () => createBackofficeComplianceTicket(token, locale, "key_rotate"),
                          });
                        })();
                      }}
                    />
                  ) : null}

                  {activeModule === "audit" ? (
                    <AuditCenterPanel
                      title={copy.audit.title}
                      actionFilterLabel={copy.audit.actionFilter}
                      userFilterLabel={copy.audit.userFilter}
                      searchLabel={copy.audit.search}
                      actionFilter={auditActionFilter}
                      userFilter={auditUserFilter}
                      onActionFilterChange={setAuditActionFilter}
                      onUserFilterChange={setAuditUserFilter}
                      onSearch={() => {
                        void loadAudit();
                      }}
                      rows={auditData?.items ?? []}
                      loading={auditLoading}
                    />
                  ) : null}

                  {activeModule === "access" ? (
                    <AccessControlPanel
                      title={copy.access.title}
                      keywordPlaceholder={copy.access.keyword}
                      searchText={copy.access.search}
                      roleText={copy.access.role}
                      enabledText={copy.access.enabled}
                      saveText={copy.access.save}
                      keyword={accessKeyword}
                      onKeywordChange={setAccessKeyword}
                      onSearch={() => {
                        void loadAccess();
                      }}
                      rows={accessData?.items ?? []}
                      loading={accessLoading}
                      drafts={accessDrafts}
                      onDraftChange={(userId, next) => {
                        setAccessDrafts((prev) => ({ ...prev, [userId]: next }));
                      }}
                      onSave={(userId) => {
                        void (async () => {
                          if (!token) {
                            return;
                          }
                          const draft = accessDrafts[userId];
                          if (!draft) {
                            return;
                          }
                          await runConfirmedWriteAction({
                            title: copy.access.save,
                            preview: { user_id: userId, ...draft },
                            dangerous: true,
                            execute: () => updateBackofficeAccessUser(token, locale, userId, draft),
                            onSuccess: async () => {
                              await loadAccess();
                            },
                          });
                        })();
                      }}
                      canWrite={canWriteModule(role, "access")}
                    />
                  ) : null}
                </Spin>
              )}
            </Content>
          </Layout>
        </Layout>
      </Refine>
    </ConfigProvider>
  );
}
