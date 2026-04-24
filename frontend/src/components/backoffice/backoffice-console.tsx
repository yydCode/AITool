"use client";

import "@ant-design/v5-patch-for-react-19";
import {
  AppstoreOutlined,
  AuditOutlined,
  ControlOutlined,
  FileTextOutlined,
  FundProjectionScreenOutlined,
  HomeOutlined,
  SearchOutlined,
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
  Form,
  Input,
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
import { ProductCenterPanel } from "@/components/backoffice/product-center-panel";
import { RuntimeConfigCenterPanel } from "@/components/backoffice/runtime-config-center-panel";
import { SeoCenterPanel } from "@/components/backoffice/seo-center-panel";
import { useAdminAuth } from "@/hooks/use-admin-auth";
import { enabledLocales, getLocaleDefinition } from "@/i18n/locales";
import { localizePath } from "@/lib/i18n";
import {
  createBackofficeComplianceTicket,
  bootstrapBackofficeSeoEntities,
  getBackofficeProduct,
  getBackofficeRuntimeConfig,
  getBackofficeSeoEntity,
  fetchBackofficeOpsConfig,
  fetchBackofficeOverview,
  listBackofficeProducts,
  listBackofficeRuntimeConfigs,
  listBackofficeRuntimeConfigVersions,
  listBackofficeSeoEntities,
  listBackofficeSeoVersions,
  getBackofficeContentDoc,
  patchBackofficeProduct,
  publishBackofficeProduct,
  publishBackofficeRuntimeConfig,
  publishBackofficeSeoEntity,
  listBackofficeAccessUsers,
  listBackofficeAuditLogs,
  listBackofficeContent,
  listBackofficeVersions,
  reorderBackofficeProducts,
  rollbackBackofficeRuntimeConfig,
  rollbackBackofficeSeoEntity,
  publishBackofficeContent,
  rollbackBackofficeContent,
  saveBackofficeRuntimeConfig,
  saveBackofficeSeoEntity,
  saveBackofficeContentDraft,
  saveBackofficeOpsConfig,
  updateBackofficeAccessUser,
  validateBackofficeSeo,
} from "@/services/backoffice";
import { fetchMetricsDashboard } from "@/services/metrics";
import type {
  BackofficeAccessListDTO,
  BackofficeAuditListDTO,
  BackofficeContentCollection,
  BackofficeContentDocDTO,
  BackofficeEnvelope,
  BackofficeOverviewDTO,
  BackofficeProductCatalogDTO,
  BackofficeRole,
  BackofficeRuntimeConfigDTO,
  BackofficeRuntimeConfigVersionItemDTO,
  BackofficeSeoEntryDTO,
  BackofficeSeoValidationIssueDTO,
  BackofficeSeoVersionItemDTO,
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
  if (module === "seo") {
    return <SearchOutlined />;
  }
  if (module === "products") {
    return <AppstoreOutlined />;
  }
  if (module === "runtime_config") {
    return <ControlOutlined />;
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
  return [
    "overview",
    "content",
    "seo",
    "products",
    "runtime_config",
    "ops",
    "billing",
    "compliance",
    "audit",
    "access",
  ].includes(value);
}

interface SeoCreateFormValues {
  entity_type: string;
  entity_id: string;
  locale: string;
  meta_title: string;
  meta_description: string;
  canonical_url?: string;
}

const SEO_ENTITY_TYPE_OPTIONS = [
  "home-pages",
  "pricing-pages",
  "faq-pages",
  "blogs-pages",
  "blog-posts",
];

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

  const [seoLoading, setSeoLoading] = useState(false);
  const [seoItems, setSeoItems] = useState<BackofficeSeoEntryDTO[]>([]);
  const [selectedSeoEntryId, setSelectedSeoEntryId] = useState<string | null>(null);
  const [seoEditorValue, setSeoEditorValue] = useState<string>("{}");
  const [seoVersions, setSeoVersions] = useState<BackofficeSeoVersionItemDTO[]>([]);
  const [selectedSeoVersionId, setSelectedSeoVersionId] = useState<string | null>(null);
  const [seoValidationIssues, setSeoValidationIssues] = useState<BackofficeSeoValidationIssueDTO[]>([]);
  const [seoCreateOpen, setSeoCreateOpen] = useState(false);
  const [seoCreateSubmitting, setSeoCreateSubmitting] = useState(false);
  const [seoCreateForm] = Form.useForm<SeoCreateFormValues>();

  const [productLoading, setProductLoading] = useState(false);
  const [productItems, setProductItems] = useState<BackofficeProductCatalogDTO[]>([]);
  const [selectedProductSlug, setSelectedProductSlug] = useState<string | null>(null);
  const [productEditorValue, setProductEditorValue] = useState<string>("{}");

  const [runtimeLoading, setRuntimeLoading] = useState(false);
  const [runtimeItems, setRuntimeItems] = useState<BackofficeRuntimeConfigDTO[]>([]);
  const [selectedRuntimeSlug, setSelectedRuntimeSlug] = useState<string | null>(null);
  const [runtimeEditorValue, setRuntimeEditorValue] = useState<string>("{}");
  const [runtimeVersions, setRuntimeVersions] = useState<BackofficeRuntimeConfigVersionItemDTO[]>([]);
  const [selectedRuntimeVersionId, setSelectedRuntimeVersionId] = useState<string | null>(null);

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

  const role = normalizeRole(runtimeRole, profile?.role ?? "admin");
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

  const loadSeoList = useCallback(async () => {
    if (!token) {
      return;
    }
    setSeoLoading(true);
    setPanelError(null);
    try {
      const response = await listBackofficeSeoEntities(token, locale, { page: 1, page_size: 40 });
      setSeoItems(response.data.items);
      const firstId = response.data.items[0]?.id ?? null;
      setSelectedSeoEntryId(firstId);
      setSeoValidationIssues([]);
    } catch (error) {
      setPanelError(toErrorMessage(error));
    } finally {
      setSeoLoading(false);
    }
  }, [locale, token]);

  const loadSeoDetail = useCallback(
    async (entryId: string) => {
      if (!token) {
        return;
      }
      const selected = seoItems.find((item) => item.id === entryId);
      if (!selected) {
        return;
      }

      setPanelError(null);
      try {
        const [detailResponse, versionsResponse] = await Promise.all([
          getBackofficeSeoEntity(token, locale, selected.entity_type, selected.entity_id),
          listBackofficeSeoVersions(token, locale, selected.entity_type, selected.entity_id, selected.locale),
        ]);
        const targetEntry =
          detailResponse.data.entries.find((item) => item.locale === selected.locale) ?? detailResponse.data.entries[0];
        if (!targetEntry) {
          return;
        }
        setSeoEditorValue(
          JSON.stringify(
            {
              locale: targetEntry.locale,
              meta_title: targetEntry.meta_title,
              meta_description: targetEntry.meta_description,
              canonical_url: targetEntry.canonical_url,
              robots_index: targetEntry.robots_index,
              robots_follow: targetEntry.robots_follow,
              og_title: targetEntry.og_title,
              og_description: targetEntry.og_description,
              og_image_asset_id: targetEntry.og_image_asset_id,
              twitter_card: targetEntry.twitter_card,
              json_ld: targetEntry.json_ld ?? {},
            },
            null,
            2,
          ),
        );
        setSeoVersions(versionsResponse.data.items);
        setSelectedSeoVersionId(versionsResponse.data.items[0]?.id ?? null);
      } catch (error) {
        setPanelError(toErrorMessage(error));
      }
    },
    [locale, seoItems, token],
  );

  const openSeoCreateModal = useCallback(() => {
    seoCreateForm.setFieldsValue({
      entity_type: "home-pages",
      entity_id: "home",
      locale,
      meta_title: "",
      meta_description: "",
      canonical_url: "",
    });
    setSeoCreateOpen(true);
  }, [locale, seoCreateForm]);

  const submitSeoCreate = useCallback(async () => {
    if (!token) {
      return;
    }
    let values: SeoCreateFormValues;
    try {
      values = await seoCreateForm.validateFields();
    } catch {
      return;
    }

    setSeoCreateSubmitting(true);
    try {
      const payload = {
        locale: values.locale,
        meta_title: values.meta_title,
        meta_description: values.meta_description,
        canonical_url: values.canonical_url?.trim() ? values.canonical_url.trim() : null,
        robots_index: true,
        robots_follow: true,
        og_title: null,
        og_description: null,
        og_image_asset_id: null,
        twitter_card: "summary_large_image",
        json_ld: {},
      };
      await runConfirmedWriteAction({
        title: copy.seo.createEntry,
        preview: { entity_type: values.entity_type, entity_id: values.entity_id, ...payload },
        execute: () => saveBackofficeSeoEntity(token, locale, values.entity_type, values.entity_id, payload),
        onSuccess: async () => {
          setSeoCreateOpen(false);
          await loadSeoList();
        },
      });
    } finally {
      setSeoCreateSubmitting(false);
    }
  }, [copy.seo.createEntry, loadSeoList, locale, runConfirmedWriteAction, seoCreateForm, token]);

  const loadProducts = useCallback(async () => {
    if (!token) {
      return;
    }
    setProductLoading(true);
    setPanelError(null);
    try {
      const response = await listBackofficeProducts(token, locale, { page: 1, page_size: 40 });
      setProductItems(response.data.items);
      const firstSlug = response.data.items[0]?.tool_slug ?? null;
      setSelectedProductSlug(firstSlug);
    } catch (error) {
      setPanelError(toErrorMessage(error));
    } finally {
      setProductLoading(false);
    }
  }, [locale, token]);

  const loadProductDetail = useCallback(
    async (toolSlug: string) => {
      if (!token) {
        return;
      }
      setPanelError(null);
      try {
        const response = await getBackofficeProduct(token, locale, toolSlug);
        setProductEditorValue(
          JSON.stringify(
            {
              display_name: response.data.display_name,
              summary: response.data.summary,
              status: response.data.status,
              sort_order: response.data.sort_order,
              entry_strategy: response.data.entry_strategy,
              icon_asset_id: response.data.icon_asset_id,
              default_locale: response.data.default_locale,
            },
            null,
            2,
          ),
        );
      } catch (error) {
        setPanelError(toErrorMessage(error));
      }
    },
    [locale, token],
  );

  const loadRuntimeConfigs = useCallback(async () => {
    if (!token) {
      return;
    }
    setRuntimeLoading(true);
    setPanelError(null);
    try {
      const response = await listBackofficeRuntimeConfigs(token, locale, { page: 1, page_size: 40 });
      setRuntimeItems(response.data.items);
      const firstSlug = response.data.items[0]?.tool_slug ?? null;
      setSelectedRuntimeSlug(firstSlug);
    } catch (error) {
      setPanelError(toErrorMessage(error));
    } finally {
      setRuntimeLoading(false);
    }
  }, [locale, token]);

  const loadRuntimeDetail = useCallback(
    async (toolSlug: string) => {
      if (!token) {
        return;
      }
      setPanelError(null);
      try {
        const [detailResponse, versionsResponse] = await Promise.all([
          getBackofficeRuntimeConfig(token, locale, toolSlug),
          listBackofficeRuntimeConfigVersions(token, locale, toolSlug),
        ]);
        setRuntimeEditorValue(
          JSON.stringify(
            {
              primary_provider: detailResponse.data.primary_provider,
              primary_model: detailResponse.data.primary_model,
              fallback_provider: detailResponse.data.fallback_provider,
              fallback_model: detailResponse.data.fallback_model,
              timeout_seconds: detailResponse.data.timeout_seconds,
              retry_policy: detailResponse.data.retry_policy,
              cost_guardrail: detailResponse.data.cost_guardrail,
            },
            null,
            2,
          ),
        );
        setRuntimeVersions(versionsResponse.data.items);
        setSelectedRuntimeVersionId(versionsResponse.data.items[0]?.id ?? null);
      } catch (error) {
        setPanelError(toErrorMessage(error));
      }
    },
    [locale, token],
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
    if (activeModule === "seo") {
      void loadSeoList();
      return;
    }
    if (activeModule === "products") {
      void loadProducts();
      return;
    }
    if (activeModule === "runtime_config") {
      void loadRuntimeConfigs();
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
  }, [
    activeModule,
    contentCollection,
    loadAccess,
    loadAudit,
    loadBilling,
    loadContentList,
    loadOpsConfig,
    loadProducts,
    loadRuntimeConfigs,
    loadSeoList,
    token,
  ]);

  useEffect(() => {
    if (selectedDocId && activeModule === "content") {
      void loadContentDetail(selectedDocId);
    }
  }, [activeModule, loadContentDetail, selectedDocId]);

  useEffect(() => {
    if (selectedSeoEntryId && activeModule === "seo") {
      void loadSeoDetail(selectedSeoEntryId);
    }
  }, [activeModule, loadSeoDetail, selectedSeoEntryId]);

  useEffect(() => {
    if (selectedProductSlug && activeModule === "products") {
      void loadProductDetail(selectedProductSlug);
    }
  }, [activeModule, loadProductDetail, selectedProductSlug]);

  useEffect(() => {
    if (selectedRuntimeSlug && activeModule === "runtime_config") {
      void loadRuntimeDetail(selectedRuntimeSlug);
    }
  }, [activeModule, loadRuntimeDetail, selectedRuntimeSlug]);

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
          colorPrimary: "#1f3a8a",
          borderRadius: 12,
        },
        components: {
          /**
           * 表格与侧栏主题覆写：
           * 1. 默认 token 在后台场景下选中行对比过重，影响可读性；
           * 2. 统一为浅色选中态，保证与当前控制台浅色背景一致。
           */
          Table: {
            rowSelectedBg: "#e8efff",
            rowSelectedHoverBg: "#dbe6ff",
            headerBg: "#f8fafc",
            headerColor: "#0f172a",
          },
          Menu: {
            itemSelectedBg: "#e8efff",
            itemSelectedColor: "#0f172a",
          },
        },
      }}
    >
      {modalContextHolder}
      <Modal
        title={copy.seo.createModalTitle}
        open={seoCreateOpen}
        confirmLoading={seoCreateSubmitting}
        onCancel={() => setSeoCreateOpen(false)}
        onOk={() => {
          void submitSeoCreate();
        }}
      >
        <Form form={seoCreateForm} layout="vertical">
          <Form.Item
            name="entity_type"
            label={copy.seo.createEntityType}
            rules={[{ required: true, message: "entity_type is required" }]}
          >
            <Select options={SEO_ENTITY_TYPE_OPTIONS.map((value) => ({ value, label: value }))} />
          </Form.Item>
          <Form.Item
            name="entity_id"
            label={copy.seo.createEntityId}
            rules={[{ required: true, message: "entity_id is required" }]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="locale" label={copy.seo.createLocale} rules={[{ required: true, message: "locale is required" }]}>
            <Select
              options={enabledLocales.map((item) => ({
                value: item,
                label: getLocaleDefinition(item)?.label ?? item,
              }))}
            />
          </Form.Item>
          <Form.Item
            name="meta_title"
            label={copy.seo.createMetaTitle}
            rules={[{ required: true, message: "meta_title is required" }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="meta_description"
            label={copy.seo.createMetaDescription}
            rules={[{ required: true, message: "meta_description is required" }]}
          >
            <Input.TextArea autoSize={{ minRows: 3, maxRows: 6 }} />
          </Form.Item>
          <Form.Item name="canonical_url" label={copy.seo.createCanonical}>
            <Input />
          </Form.Item>
        </Form>
      </Modal>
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

                  {activeModule === "seo" ? (
                    <SeoCenterPanel
                      title={copy.seo.title}
                      description={copy.seo.description}
                      listTitle={copy.seo.listTitle}
                      detailTitle={copy.seo.detailTitle}
                      versionsTitle={copy.seo.versionsTitle}
                      emptyHint={copy.seo.emptyHint}
                      refreshLabel={copy.refreshLabel}
                      validateLabel={copy.seo.validate}
                      bootstrapLabel={copy.seo.bootstrap}
                      createEntryLabel={copy.seo.createEntry}
                      saveDraftLabel={copy.seo.saveDraft}
                      publishLabel={copy.seo.publish}
                      rollbackLabel={copy.seo.rollback}
                      loading={seoLoading}
                      items={seoItems}
                      selectedEntryId={selectedSeoEntryId}
                      onSelectEntry={setSelectedSeoEntryId}
                      editorValue={seoEditorValue}
                      onEditorValueChange={setSeoEditorValue}
                      versions={seoVersions}
                      selectedVersionId={selectedSeoVersionId}
                      onSelectVersion={setSelectedSeoVersionId}
                      validationIssues={seoValidationIssues}
                      canWrite={canWriteModule(role, "seo")}
                      onRefresh={() => {
                        void loadSeoList();
                      }}
                      onBootstrap={() => {
                        void (async () => {
                          if (!token) {
                            return;
                          }
                          await runConfirmedWriteAction({
                            title: copy.seo.bootstrap,
                            preview: { source: "payload-content", overwrite: false },
                            execute: () => bootstrapBackofficeSeoEntities(token, locale, { overwrite: false }),
                            onSuccess: async () => {
                              await loadSeoList();
                            },
                          });
                        })();
                      }}
                      onCreateEntry={() => {
                        openSeoCreateModal();
                      }}
                      onValidate={() => {
                        void (async () => {
                          if (!token || !selectedSeoEntryId) {
                            return;
                          }
                          const selected = seoItems.find((item) => item.id === selectedSeoEntryId);
                          if (!selected) {
                            return;
                          }
                          let payload: Record<string, unknown>;
                          try {
                            payload = parseEditorJson(seoEditorValue);
                          } catch (error) {
                            message.error(toErrorMessage(error));
                            return;
                          }
                          const result = await validateBackofficeSeo(token, locale, {
                            meta_title: String(payload.meta_title ?? ""),
                            meta_description: String(payload.meta_description ?? ""),
                            canonical_url: typeof payload.canonical_url === "string" ? payload.canonical_url : null,
                            robots_index: Boolean(payload.robots_index ?? true),
                            robots_follow: Boolean(payload.robots_follow ?? true),
                          });
                          setSeoValidationIssues(result.data.issues);
                          if (result.data.passed) {
                            message.success("SEO validation passed");
                          }
                          if (!result.data.passed) {
                            message.warning("SEO validation has issues");
                          }
                        })();
                      }}
                      onSaveDraft={() => {
                        void (async () => {
                          if (!token || !selectedSeoEntryId) {
                            return;
                          }
                          const selected = seoItems.find((item) => item.id === selectedSeoEntryId);
                          if (!selected) {
                            return;
                          }
                          let payload: Record<string, unknown>;
                          try {
                            payload = parseEditorJson(seoEditorValue);
                          } catch (error) {
                            message.error(toErrorMessage(error));
                            return;
                          }
                          await runConfirmedWriteAction({
                            title: copy.seo.saveDraft,
                            preview: payload,
                            execute: () =>
                              saveBackofficeSeoEntity(token, locale, selected.entity_type, selected.entity_id, {
                                locale: String(payload.locale ?? selected.locale),
                                meta_title: String(payload.meta_title ?? ""),
                                meta_description: String(payload.meta_description ?? ""),
                                canonical_url:
                                  typeof payload.canonical_url === "string" ? payload.canonical_url : null,
                                robots_index: Boolean(payload.robots_index ?? true),
                                robots_follow: Boolean(payload.robots_follow ?? true),
                                og_title: typeof payload.og_title === "string" ? payload.og_title : null,
                                og_description:
                                  typeof payload.og_description === "string" ? payload.og_description : null,
                                og_image_asset_id:
                                  typeof payload.og_image_asset_id === "string" ? payload.og_image_asset_id : null,
                                twitter_card: typeof payload.twitter_card === "string" ? payload.twitter_card : null,
                                json_ld:
                                  typeof payload.json_ld === "object" && payload.json_ld !== null
                                    ? (payload.json_ld as Record<string, unknown>)
                                    : null,
                              }),
                            onSuccess: async () => {
                              await loadSeoList();
                              await loadSeoDetail(selectedSeoEntryId);
                            },
                          });
                        })();
                      }}
                      onPublish={() => {
                        void (async () => {
                          if (!token || !selectedSeoEntryId) {
                            return;
                          }
                          const selected = seoItems.find((item) => item.id === selectedSeoEntryId);
                          if (!selected) {
                            return;
                          }
                          let payload: Record<string, unknown>;
                          try {
                            payload = parseEditorJson(seoEditorValue);
                          } catch (error) {
                            message.error(toErrorMessage(error));
                            return;
                          }
                          await runConfirmedWriteAction({
                            title: copy.seo.publish,
                            preview: { entity_type: selected.entity_type, entity_id: selected.entity_id, payload },
                            dangerous: true,
                            execute: () =>
                              publishBackofficeSeoEntity(token, locale, selected.entity_type, selected.entity_id, {
                                locale: typeof payload.locale === "string" ? payload.locale : selected.locale,
                              }),
                            onSuccess: async () => {
                              await loadSeoList();
                              await loadSeoDetail(selectedSeoEntryId);
                            },
                          });
                        })();
                      }}
                      onRollback={() => {
                        void (async () => {
                          if (!token || !selectedSeoEntryId || !selectedSeoVersionId) {
                            return;
                          }
                          const selected = seoItems.find((item) => item.id === selectedSeoEntryId);
                          const selectedVersion = seoVersions.find((item) => item.id === selectedSeoVersionId);
                          if (!selected || !selectedVersion) {
                            return;
                          }
                          await runConfirmedWriteAction({
                            title: copy.seo.rollback,
                            preview: selectedVersion.snapshot,
                            dangerous: true,
                            execute: () =>
                              rollbackBackofficeSeoEntity(token, locale, selected.entity_type, selected.entity_id, {
                                locale: selected.locale,
                                version: selectedVersion.version,
                              }),
                            onSuccess: async () => {
                              await loadSeoList();
                              await loadSeoDetail(selectedSeoEntryId);
                            },
                          });
                        })();
                      }}
                    />
                  ) : null}

                  {activeModule === "products" ? (
                    <ProductCenterPanel
                      title={copy.products.title}
                      description={copy.products.description}
                      listTitle={copy.products.listTitle}
                      detailTitle={copy.products.detailTitle}
                      refreshLabel={copy.refreshLabel}
                      saveLabel={copy.products.save}
                      publishLabel={copy.products.publish}
                      reorderLabel={copy.products.reorder}
                      loading={productLoading}
                      items={productItems}
                      selectedToolSlug={selectedProductSlug}
                      onSelectToolSlug={setSelectedProductSlug}
                      editorValue={productEditorValue}
                      onEditorValueChange={setProductEditorValue}
                      canWrite={canWriteModule(role, "products")}
                      onRefresh={() => {
                        void loadProducts();
                      }}
                      onSave={() => {
                        void (async () => {
                          if (!token || !selectedProductSlug) {
                            return;
                          }
                          let payload: Record<string, unknown>;
                          try {
                            payload = parseEditorJson(productEditorValue);
                          } catch (error) {
                            message.error(toErrorMessage(error));
                            return;
                          }
                          await runConfirmedWriteAction({
                            title: copy.products.save,
                            preview: payload,
                            execute: () =>
                              patchBackofficeProduct(token, locale, selectedProductSlug, {
                                display_name:
                                  typeof payload.display_name === "string" ? payload.display_name : undefined,
                                summary: typeof payload.summary === "string" ? payload.summary : undefined,
                                status:
                                  payload.status === "draft" || payload.status === "published" || payload.status === "hidden"
                                    ? payload.status
                                    : undefined,
                                sort_order: typeof payload.sort_order === "number" ? payload.sort_order : undefined,
                                entry_strategy:
                                  payload.entry_strategy === "workspace_only" || payload.entry_strategy === "legacy_redirect"
                                    ? payload.entry_strategy
                                    : undefined,
                                icon_asset_id:
                                  typeof payload.icon_asset_id === "string" ? payload.icon_asset_id : undefined,
                                default_locale:
                                  typeof payload.default_locale === "string" ? payload.default_locale : undefined,
                              }),
                            onSuccess: async () => {
                              await loadProducts();
                              await loadProductDetail(selectedProductSlug);
                            },
                          });
                        })();
                      }}
                      onPublish={() => {
                        void (async () => {
                          if (!token || !selectedProductSlug) {
                            return;
                          }
                          await runConfirmedWriteAction({
                            title: copy.products.publish,
                            preview: { tool_slug: selectedProductSlug },
                            dangerous: true,
                            execute: () => publishBackofficeProduct(token, locale, selectedProductSlug),
                            onSuccess: async () => {
                              await loadProducts();
                              await loadProductDetail(selectedProductSlug);
                            },
                          });
                        })();
                      }}
                      onReorder={() => {
                        void (async () => {
                          if (!token || !selectedProductSlug) {
                            return;
                          }
                          let payload: Record<string, unknown>;
                          try {
                            payload = parseEditorJson(productEditorValue);
                          } catch (error) {
                            message.error(toErrorMessage(error));
                            return;
                          }
                          const sortOrder =
                            typeof payload.sort_order === "number"
                              ? payload.sort_order
                              : Number(payload.sort_order ?? 0) || 0;
                          await runConfirmedWriteAction({
                            title: copy.products.reorder,
                            preview: { tool_slug: selectedProductSlug, sort_order: sortOrder },
                            execute: () =>
                              reorderBackofficeProducts(token, locale, [
                                { tool_slug: selectedProductSlug, sort_order: sortOrder },
                              ]),
                            onSuccess: async () => {
                              await loadProducts();
                            },
                          });
                        })();
                      }}
                    />
                  ) : null}

                  {activeModule === "runtime_config" ? (
                    <RuntimeConfigCenterPanel
                      title={copy.runtimeConfig.title}
                      description={copy.runtimeConfig.description}
                      listTitle={copy.runtimeConfig.listTitle}
                      detailTitle={copy.runtimeConfig.detailTitle}
                      versionsTitle={copy.runtimeConfig.versionsTitle}
                      refreshLabel={copy.refreshLabel}
                      saveLabel={copy.runtimeConfig.saveDraft}
                      publishLabel={copy.runtimeConfig.publish}
                      rollbackLabel={copy.runtimeConfig.rollback}
                      loading={runtimeLoading}
                      items={runtimeItems}
                      selectedToolSlug={selectedRuntimeSlug}
                      onSelectToolSlug={setSelectedRuntimeSlug}
                      editorValue={runtimeEditorValue}
                      onEditorValueChange={setRuntimeEditorValue}
                      versions={runtimeVersions}
                      selectedVersionId={selectedRuntimeVersionId}
                      onSelectVersion={setSelectedRuntimeVersionId}
                      canWrite={canWriteModule(role, "runtime_config")}
                      onRefresh={() => {
                        void loadRuntimeConfigs();
                      }}
                      onSave={() => {
                        void (async () => {
                          if (!token || !selectedRuntimeSlug) {
                            return;
                          }
                          let payload: Record<string, unknown>;
                          try {
                            payload = parseEditorJson(runtimeEditorValue);
                          } catch (error) {
                            message.error(toErrorMessage(error));
                            return;
                          }
                          await runConfirmedWriteAction({
                            title: copy.runtimeConfig.saveDraft,
                            preview: payload,
                            execute: () =>
                              saveBackofficeRuntimeConfig(token, locale, selectedRuntimeSlug, {
                                primary_provider: String(payload.primary_provider ?? ""),
                                primary_model: String(payload.primary_model ?? ""),
                                fallback_provider:
                                  typeof payload.fallback_provider === "string" ? payload.fallback_provider : null,
                                fallback_model:
                                  typeof payload.fallback_model === "string" ? payload.fallback_model : null,
                                timeout_seconds:
                                  typeof payload.timeout_seconds === "number"
                                    ? payload.timeout_seconds
                                    : Number(payload.timeout_seconds ?? 120) || 120,
                                retry_policy:
                                  typeof payload.retry_policy === "object" && payload.retry_policy !== null
                                    ? (payload.retry_policy as Record<string, unknown>)
                                    : {},
                                cost_guardrail:
                                  typeof payload.cost_guardrail === "object" && payload.cost_guardrail !== null
                                    ? (payload.cost_guardrail as Record<string, unknown>)
                                    : {},
                              }),
                            onSuccess: async () => {
                              await loadRuntimeConfigs();
                              await loadRuntimeDetail(selectedRuntimeSlug);
                            },
                          });
                        })();
                      }}
                      onPublish={() => {
                        void (async () => {
                          if (!token || !selectedRuntimeSlug) {
                            return;
                          }
                          await runConfirmedWriteAction({
                            title: copy.runtimeConfig.publish,
                            preview: { tool_slug: selectedRuntimeSlug },
                            dangerous: true,
                            execute: () => publishBackofficeRuntimeConfig(token, locale, selectedRuntimeSlug),
                            onSuccess: async () => {
                              await loadRuntimeConfigs();
                              await loadRuntimeDetail(selectedRuntimeSlug);
                            },
                          });
                        })();
                      }}
                      onRollback={() => {
                        void (async () => {
                          if (!token || !selectedRuntimeSlug || !selectedRuntimeVersionId) {
                            return;
                          }
                          const selectedVersion = runtimeVersions.find((item) => item.id === selectedRuntimeVersionId);
                          if (!selectedVersion) {
                            return;
                          }
                          await runConfirmedWriteAction({
                            title: copy.runtimeConfig.rollback,
                            preview: selectedVersion.snapshot,
                            dangerous: true,
                            execute: () =>
                              rollbackBackofficeRuntimeConfig(token, locale, selectedRuntimeSlug, selectedVersion.version),
                            onSuccess: async () => {
                              await loadRuntimeConfigs();
                              await loadRuntimeDetail(selectedRuntimeSlug);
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
