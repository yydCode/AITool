import "dotenv/config";

import { sqliteAdapter } from "@payloadcms/db-sqlite";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import path from "node:path";
import { buildConfig, type Payload } from "payload";
import { en } from "payload/i18n/en";
import { zh } from "payload/i18n/zh";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

import { BlogPosts } from "./collections/blog-posts";
import { BlogsPages } from "./collections/blogs-pages";
import { FaqPages } from "./collections/faq-pages";
import { HomePages } from "./collections/home-pages";
import { OpsConfigs } from "./collections/ops-configs";
import { PricingPages } from "./collections/pricing-pages";
import { SiteSettings } from "./collections/site-settings";
import { SUPPORTED_LOCALES } from "./collections/shared";
import { ToolLandingPages } from "./collections/tool-landing-pages";
import { Users } from "./collections/users";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);
const ADMIN_USERS_COLLECTION = "users" as const;

interface AdminAccount {
  email: string;
  password: string;
  name: string;
  role: "admin" | "editor";
}

function normalizeAdminAccount(input: unknown): AdminAccount | null {
  if (!input || typeof input !== "object") {
    return null;
  }

  const record = input as Record<string, unknown>;
  const email = String(record.email ?? "")
    .trim()
    .toLowerCase();
  const password = String(record.password ?? "").trim();
  const name = String(record.name ?? email).trim();
  const role = String(record.role ?? "admin").trim() === "editor" ? "editor" : "admin";

  if (!email || !password || !name) {
    return null;
  }

  return {
    email,
    password,
    name,
    role,
  };
}

function parseAdminAccountsFromEnv(): AdminAccount[] {
  const raw = (process.env.PAYLOAD_ADMIN_ACCOUNTS ?? "").trim();
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.map((item) => normalizeAdminAccount(item)).filter((item): item is AdminAccount => item !== null);
  } catch {
    return [];
  }
}

function resolveAdminAccounts(): AdminAccount[] {
  const accounts = parseAdminAccountsFromEnv();
  if (accounts.length > 0) {
    return accounts;
  }

  const fallback = normalizeAdminAccount({
    email: process.env.PAYLOAD_ADMIN_EMAIL ?? "admin@toolwebsite.local",
    password: process.env.PAYLOAD_ADMIN_PASSWORD ?? "change-this-admin-password",
    name: process.env.PAYLOAD_ADMIN_NAME ?? "Payload Admin",
    role: process.env.PAYLOAD_ADMIN_ROLE ?? "admin",
  });

  return fallback ? [fallback] : [];
}

/**
 * 启动时兜底创建管理员账号：
 * 1. 确保官方 Admin 首次部署后可直接登录；
 * 2. 管理员集合与业务前台用户表完全独立，避免权限体系耦合；
 * 3. 仅在账号不存在时创建，不强制覆盖已有账号密码。
 */
async function ensureBootstrapAdmins(payload: Payload): Promise<void> {
  const accounts = resolveAdminAccounts();

  if (accounts.length === 0) {
    payload.logger.warn("[payload-cms] no admin accounts configured");
    return;
  }

  for (const account of accounts) {
    const existing = await payload.find({
      collection: ADMIN_USERS_COLLECTION,
      where: {
        email: {
          equals: account.email,
        },
      },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });

    const first = existing.docs[0] as { id?: number | string; name?: string; role?: string } | undefined;

    if (!first?.id) {
      await payload.create({
        collection: ADMIN_USERS_COLLECTION,
        overrideAccess: true,
        data: {
          email: account.email,
          password: account.password,
          name: account.name,
          role: account.role,
        },
      });

      payload.logger.info(`[payload-cms] bootstrap admin created: ${account.email}`);
      continue;
    }

    const needProfileSync = first.name !== account.name || first.role !== account.role;
    if (needProfileSync) {
      await payload.update({
        collection: ADMIN_USERS_COLLECTION,
        id: first.id,
        overrideAccess: true,
        data: {
          name: account.name,
          role: account.role,
        },
      });
      payload.logger.info(`[payload-cms] bootstrap admin profile synced: ${account.email}`);
      continue;
    }

    payload.logger.info(`[payload-cms] bootstrap admin exists: ${account.email}`);
  }
}

export default buildConfig({
  /**
   * Admin 界面语言配置：
   * 1. 增加官方中文翻译包（zh）；
   * 2. 将回退语言设为中文，确保默认后台文案优先展示中文；
   * 3. 保留英文，避免第三方插件仅提供英文时完全不可读。
   */
  i18n: {
    fallbackLanguage: "zh",
    supportedLanguages: {
      zh,
      en,
    },
  },
  admin: {
    user: ADMIN_USERS_COLLECTION,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [
    Users,
    SiteSettings,
    HomePages,
    PricingPages,
    FaqPages,
    BlogsPages,
    ToolLandingPages,
    BlogPosts,
    OpsConfigs,
  ],
  editor: lexicalEditor(),
  localization: {
    locales: [...SUPPORTED_LOCALES],
    defaultLocale: "en",
    fallback: true,
  },
  secret: process.env.PAYLOAD_SECRET ?? "change-this-payload-secret",
  db: sqliteAdapter({
    client: {
      url: process.env.PAYLOAD_DATABASE_URI ?? "file:./.data/payload.db",
    },
    /**
     * 关闭开发态自动 push schema，避免在集合字段变更后触发交互式/重型对比流程，
     * 导致内容 API 首次请求长时间阻塞甚至超时。
     * 结构变更统一通过显式迁移流程处理。
     */
    push: false,
  }),
  sharp,
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  onInit: async (payload) => {
    await ensureBootstrapAdmins(payload);
  },
});
