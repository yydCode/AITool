import type { Locale } from "@/types/marketing";

import type { BackofficeModuleKey } from "./backoffice-role";

interface BackofficeCopy {
  title: string;
  subtitle: string;
  languageLabel: string;
  roleLabelPrefix: string;
  logoutLabel: string;
  noPermissionTitle: string;
  noPermissionDescription: string;
  loading: string;
  retry: string;
  writePreviewTitle: string;
  confirmLabel: string;
  cancelLabel: string;
  writeSuccessTitle: string;
  auditLabel: string;
  requestLabel: string;
  refreshLabel: string;
  menu: Record<BackofficeModuleKey, string>;
  collections: Record<string, string>;
  overview: {
    metrics: {
      registered: string;
      activated: string;
      paid: string;
      repurchased: string;
    };
    recentAuditTitle: string;
  };
  content: {
    title: string;
    listTitle: string;
    detailTitle: string;
    versionsTitle: string;
    chooseCollection: string;
    createDraft: string;
    saveDraft: string;
    publish: string;
    rollback: string;
    previewLabel: string;
  };
  seo: {
    title: string;
    description: string;
    listTitle: string;
    detailTitle: string;
    versionsTitle: string;
    emptyHint: string;
    validate: string;
    bootstrap: string;
    createEntry: string;
    createModalTitle: string;
    createEntityType: string;
    createEntityId: string;
    createLocale: string;
    createMetaTitle: string;
    createMetaDescription: string;
    createCanonical: string;
    saveDraft: string;
    publish: string;
    rollback: string;
  };
  products: {
    title: string;
    description: string;
    listTitle: string;
    detailTitle: string;
    save: string;
    publish: string;
    reorder: string;
  };
  runtimeConfig: {
    title: string;
    description: string;
    listTitle: string;
    detailTitle: string;
    versionsTitle: string;
    saveDraft: string;
    publish: string;
    rollback: string;
  };
  ops: {
    title: string;
    description: string;
    saveDraft: string;
    publish: string;
  };
  billing: {
    title: string;
    subscription: string;
    creditLedger: string;
    usageEvents: string;
  };
  compliance: {
    title: string;
    description: string;
    dataExport: string;
    dataDelete: string;
    keyRotate: string;
  };
  audit: {
    title: string;
    actionFilter: string;
    userFilter: string;
    search: string;
  };
  access: {
    title: string;
    keyword: string;
    search: string;
    role: string;
    enabled: string;
    save: string;
  };
}

const ZH_CN_COPY: BackofficeCopy = {
  title: "运营控制台",
  subtitle: "统一管理内容发布、运营配置、经营看板、合规与审计。",
  languageLabel: "语言",
  roleLabelPrefix: "当前角色",
  logoutLabel: "退出后台",
  noPermissionTitle: "无访问权限",
  noPermissionDescription: "你没有访问该模块的权限，请联系 Owner 开通。",
  loading: "加载中...",
  retry: "重试",
  writePreviewTitle: "变更预览",
  confirmLabel: "确认执行",
  cancelLabel: "取消",
  writeSuccessTitle: "变更已提交",
  auditLabel: "审计 ID",
  requestLabel: "请求 ID",
  refreshLabel: "刷新",
  menu: {
    overview: "总览",
    content: "内容中心",
    seo: "SEO 中心",
    products: "产品中心",
    runtime_config: "运行配置",
    ops: "运营配置",
    billing: "增长与计费",
    compliance: "合规工单",
    audit: "审计中心",
    access: "权限治理",
  },
  collections: {
    "home-pages": "首页",
    "pricing-pages": "定价页",
    "faq-pages": "FAQ",
    "blogs-pages": "博客索引",
    "tool-landing-pages": "工具页",
    "blog-posts": "博客文章",
  },
  overview: {
    metrics: {
      registered: "注册用户",
      activated: "激活用户",
      paid: "付费用户",
      repurchased: "复购用户",
    },
    recentAuditTitle: "最近关键操作",
  },
  content: {
    title: "内容发布工作区",
    listTitle: "文档列表",
    detailTitle: "文档编辑",
    versionsTitle: "版本历史",
    chooseCollection: "选择内容集合",
    createDraft: "新建草稿",
    saveDraft: "保存草稿",
    publish: "发布",
    rollback: "回滚",
    previewLabel: "变更预览 JSON",
  },
  seo: {
    title: "SEO 中心",
    description: "按实体与语言统一管理 meta、robots、canonical 与版本回滚。",
    listTitle: "SEO 条目列表",
    detailTitle: "SEO 编辑器",
    versionsTitle: "SEO 版本",
    emptyHint: "当前没有 SEO 条目，可先初始化导入或手动新建第一条。",
    validate: "校验",
    bootstrap: "初始化导入",
    createEntry: "新建条目",
    createModalTitle: "新建 SEO 条目",
    createEntityType: "实体类型",
    createEntityId: "实体 ID",
    createLocale: "语言",
    createMetaTitle: "Meta 标题",
    createMetaDescription: "Meta 描述",
    createCanonical: "Canonical URL",
    saveDraft: "保存草稿",
    publish: "发布",
    rollback: "回滚版本",
  },
  products: {
    title: "产品中心",
    description: "统一维护公开工具目录、上下架状态、入口策略与排序。",
    listTitle: "产品目录列表",
    detailTitle: "产品配置编辑器",
    save: "保存",
    publish: "发布",
    reorder: "更新排序",
  },
  runtimeConfig: {
    title: "运行配置中心",
    description: "维护工具主备 provider/model、超时、重试与成本护栏。",
    listTitle: "运行配置列表",
    detailTitle: "运行配置编辑器",
    versionsTitle: "配置版本",
    saveDraft: "保存草稿",
    publish: "发布配置",
    rollback: "回滚版本",
  },
  ops: {
    title: "运营配置工作区",
    description: "支持公告条、活动位、关键词、重定向、实验开关。",
    saveDraft: "保存草稿",
    publish: "发布配置",
  },
  billing: {
    title: "增长与计费看板",
    subscription: "订阅状态",
    creditLedger: "充值流水",
    usageEvents: "使用成本事件",
  },
  compliance: {
    title: "合规工单中心",
    description: "支持数据导出、数据删除、密钥轮换，所有操作写入审计。",
    dataExport: "发起数据导出",
    dataDelete: "发起数据删除",
    keyRotate: "发起密钥轮换",
  },
  audit: {
    title: "审计日志查询",
    actionFilter: "动作",
    userFilter: "用户 ID",
    search: "筛选",
  },
  access: {
    title: "角色与后台可用状态",
    keyword: "邮箱或姓名",
    search: "搜索",
    role: "角色",
    enabled: "后台可用",
    save: "保存",
  },
};

const EN_COPY: BackofficeCopy = {
  ...ZH_CN_COPY,
  title: "Operations Console",
  subtitle: "Manage content, ops config, growth, compliance, and audit in one place.",
  roleLabelPrefix: "Current role",
  logoutLabel: "Logout",
  noPermissionTitle: "No Access",
  noPermissionDescription: "You do not have permission for this module. Contact an Owner.",
  loading: "Loading...",
  retry: "Retry",
  writePreviewTitle: "Change Preview",
  confirmLabel: "Confirm",
  cancelLabel: "Cancel",
  writeSuccessTitle: "Change Submitted",
  auditLabel: "Audit ID",
  requestLabel: "Request ID",
  refreshLabel: "Refresh",
  menu: {
    overview: "Overview",
    content: "Content Center",
    seo: "SEO Center",
    products: "Products",
    runtime_config: "Runtime Config",
    ops: "Ops Config",
    billing: "Growth & Billing",
    compliance: "Compliance",
    audit: "Audit Center",
    access: "Access Control",
  },
  seo: {
    ...ZH_CN_COPY.seo,
    title: "SEO Center",
    description: "Manage meta, robots, canonical, and version rollback by entity and locale.",
    listTitle: "SEO Entries",
    detailTitle: "SEO Editor",
    versionsTitle: "SEO Versions",
    emptyHint: "No SEO entries yet. Initialize from content or create one manually.",
    validate: "Validate",
    bootstrap: "Initialize",
    createEntry: "Create Entry",
    createModalTitle: "Create SEO Entry",
    createEntityType: "Entity Type",
    createEntityId: "Entity ID",
    createLocale: "Locale",
    createMetaTitle: "Meta Title",
    createMetaDescription: "Meta Description",
    createCanonical: "Canonical URL",
    saveDraft: "Save Draft",
    publish: "Publish",
    rollback: "Rollback",
  },
};

const FR_COPY: BackofficeCopy = {
  ...EN_COPY,
  title: "Console d'Opérations",
  subtitle: "Pilotez contenu, opérations, croissance, conformité et audit.",
  roleLabelPrefix: "Rôle actuel",
  logoutLabel: "Déconnexion",
  noPermissionTitle: "Accès refusé",
  noPermissionDescription: "Vous n'avez pas l'autorisation pour ce module.",
  refreshLabel: "Rafraîchir",
  menu: {
    overview: "Vue d'ensemble",
    content: "Centre de contenu",
    seo: "Centre SEO",
    products: "Produits",
    runtime_config: "Config Runtime",
    ops: "Config Ops",
    billing: "Croissance & Facturation",
    compliance: "Conformité",
    audit: "Centre d'audit",
    access: "Contrôle d'accès",
  },
};

const ES_COPY: BackofficeCopy = {
  ...EN_COPY,
  title: "Consola de Operaciones",
  subtitle: "Gestiona contenido, operaciones, crecimiento, cumplimiento y auditoría.",
  roleLabelPrefix: "Rol actual",
  logoutLabel: "Cerrar sesión",
  noPermissionTitle: "Sin acceso",
  noPermissionDescription: "No tienes permisos para este módulo.",
  refreshLabel: "Actualizar",
  menu: {
    overview: "Resumen",
    content: "Centro de Contenido",
    seo: "Centro SEO",
    products: "Productos",
    runtime_config: "Config Runtime",
    ops: "Configuración Ops",
    billing: "Crecimiento y Cobro",
    compliance: "Cumplimiento",
    audit: "Centro de Auditoría",
    access: "Control de Acceso",
  },
};

export function getBackofficeCopy(locale: Locale): BackofficeCopy {
  if (locale === "zh-CN") {
    return ZH_CN_COPY;
  }
  if (locale === "fr") {
    return FR_COPY;
  }
  if (locale === "es") {
    return ES_COPY;
  }
  return EN_COPY;
}
