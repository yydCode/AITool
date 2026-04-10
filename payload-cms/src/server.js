import "dotenv/config";
import { randomUUID } from "node:crypto";
import express from "express";

import payloadConfig from "../payload.config.mjs";
import { verifyApiKey, verifyAdminSession, verifySsoToken, signAdminSession } from "./auth.js";
import { JsonStore } from "./storage.js";
import { validateDocument } from "./validation.js";

const app = express();
app.use(express.json({ limit: "5mb" }));

const store = new JsonStore(payloadConfig.dataFilePath);
const collectionValues = Object.values(payloadConfig.collections);
const collectionSet = new Set(collectionValues);

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function getHeaderLocale(request) {
  const locale = request.query.locale;
  if (typeof locale === "string" && locale.trim().length > 0) {
    return locale.trim();
  }
  return payloadConfig.locale.defaultLocale;
}

function ensureCollectionExists(collection) {
  if (!collectionSet.has(collection)) {
    return false;
  }

  const payload = store.read();
  if (!Array.isArray(payload.collections[collection])) {
    payload.collections[collection] = [];
    store.write(payload);
  }
  return true;
}

/**
 * 兼容 Payload where 过滤最小子集：
 * - where[field][equals]=value
 * - 支持字段是本地化对象（按 locale -> en 回退）。
 */
function parseEqualsFilters(query) {
  const filters = [];
  for (const [queryKey, queryValue] of Object.entries(query)) {
    const match = queryKey.match(/^where\[(.+?)\]\[equals\]$/);
    if (!match || typeof queryValue !== "string") {
      continue;
    }
    filters.push({ field: match[1], value: queryValue });
  }
  return filters;
}

function pickLocalizedValue(value, locale) {
  if (!isRecord(value)) {
    return value;
  }

  if (value[locale] !== undefined && value[locale] !== null) {
    return value[locale];
  }
  if (value.en !== undefined && value.en !== null) {
    return value.en;
  }
  return value;
}

function readFieldValue(doc, fieldPath, locale) {
  const segments = fieldPath.split(".").filter(Boolean);
  let cursor = doc;
  for (const segment of segments) {
    if (!isRecord(cursor)) {
      return undefined;
    }
    cursor = cursor[segment];
  }
  return pickLocalizedValue(cursor, locale);
}

function applyFilters(docs, filters, locale) {
  if (filters.length === 0) {
    return docs;
  }

  return docs.filter((doc) => {
    return filters.every((filterItem) => {
      const value = readFieldValue(doc, filterItem.field, locale);
      return String(value ?? "") === filterItem.value;
    });
  });
}

function applySort(docs, sortRaw, locale) {
  if (typeof sortRaw !== "string" || !sortRaw.trim()) {
    return docs;
  }

  const sortValue = sortRaw.trim();
  const desc = sortValue.startsWith("-");
  const field = desc ? sortValue.slice(1) : sortValue;

  return [...docs].sort((left, right) => {
    const leftValue = String(readFieldValue(left, field, locale) ?? "");
    const rightValue = String(readFieldValue(right, field, locale) ?? "");

    if (leftValue === rightValue) {
      return 0;
    }

    if (desc) {
      return leftValue < rightValue ? 1 : -1;
    }
    return leftValue > rightValue ? 1 : -1;
  });
}

function parseLimit(limitRaw) {
  if (typeof limitRaw !== "string") {
    return 10;
  }
  const parsed = Number.parseInt(limitRaw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 10;
  }
  return Math.min(parsed, 100);
}

function mergeDocument(previous, patch) {
  const merged = { ...previous };
  for (const [key, value] of Object.entries(patch)) {
    if (isRecord(previous[key]) && isRecord(value)) {
      merged[key] = { ...previous[key], ...value };
      continue;
    }
    merged[key] = value;
  }
  return merged;
}

function authMiddleware(request, response, next) {
  if (!verifyApiKey(request, payloadConfig.apiKey)) {
    response.status(401).json({ message: "invalid api key" });
    return;
  }
  next();
}

app.get("/health", (_request, response) => {
  response.json({ status: "ok", service: "payload-cms" });
});

app.get("/admin", (request, response) => {
  const cookieToken = request.header("x-payload-admin-session") ?? "";
  const ssoToken = typeof request.query.token === "string" ? request.query.token : "";

  let adminSession = verifyAdminSession(cookieToken, payloadConfig.adminSessionSecret);
  if (!adminSession && ssoToken) {
    const bridgePayload = verifySsoToken(ssoToken, payloadConfig.adminSsoBridgeSecret || payloadConfig.adminSessionSecret);
    if (bridgePayload) {
      const nextSessionPayload = {
        email: bridgePayload.email,
        name: bridgePayload.name,
        role: bridgePayload.role,
        exp: Math.floor(Date.now() / 1000) + 60 * 60,
      };
      const signedSession = signAdminSession(nextSessionPayload, payloadConfig.adminSessionSecret);
      adminSession = nextSessionPayload;
      response.setHeader("x-payload-admin-session", signedSession);

      const snapshot = store.read();
      snapshot.adminUsers[bridgePayload.email] = {
        email: bridgePayload.email,
        name: bridgePayload.name,
        role: bridgePayload.role,
        lastLoginAt: new Date().toISOString(),
      };
      store.write(snapshot);
    }
  }

  const profile = adminSession
    ? `<p>当前登录：<strong>${adminSession.email}</strong>（${adminSession.role}）</p>`
    : "<p>当前未登录桥接会话。你仍可直接通过 API key 管理数据。</p>";

  response.setHeader("content-type", "text/html; charset=utf-8");
  response.send(`<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Payload CMS Admin</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif; margin: 0; background: #0f172a; color: #e2e8f0; }
      .wrap { max-width: 880px; margin: 0 auto; padding: 48px 20px; }
      .card { border: 1px solid #334155; background: #0b1220; border-radius: 16px; padding: 24px; }
      h1 { margin-top: 0; font-size: 28px; }
      code { background: #111827; padding: 2px 6px; border-radius: 6px; }
      ul { line-height: 1.9; }
      a { color: #38bdf8; }
    </style>
  </head>
  <body>
    <main class="wrap">
      <section class="card">
        <h1>Payload CMS Admin（Harness L2）</h1>
        <p>这是仓库内可运行的 CMS Admin 入口，用于联调内容发布、Webhook 与 SSO bridge。</p>
        ${profile}
        <h2>已注册集合</h2>
        <ul>
          ${collectionValues.map((item) => `<li><code>${item}</code></li>`).join("\n")}
        </ul>
        <p>健康检查：<a href="/health">/health</a></p>
      </section>
    </main>
  </body>
</html>`);
});

app.use("/api", authMiddleware);

app.get("/api/:collection", (request, response) => {
  const { collection } = request.params;
  if (!ensureCollectionExists(collection)) {
    response.status(404).json({ message: "collection not found" });
    return;
  }

  const snapshot = store.read();
  const docs = Array.isArray(snapshot.collections[collection]) ? snapshot.collections[collection] : [];

  const locale = getHeaderLocale(request);
  const filters = parseEqualsFilters(request.query);
  const filtered = applyFilters(docs, filters, locale);
  const sorted = applySort(filtered, request.query.sort, locale);
  const limit = parseLimit(request.query.limit);

  response.json({
    docs: sorted.slice(0, limit),
    totalDocs: sorted.length,
    limit,
    page: 1,
    totalPages: Math.max(1, Math.ceil(sorted.length / limit)),
  });
});

app.get("/api/:collection/:id", (request, response) => {
  const { collection, id } = request.params;
  if (!ensureCollectionExists(collection)) {
    response.status(404).json({ message: "collection not found" });
    return;
  }

  const snapshot = store.read();
  const docs = Array.isArray(snapshot.collections[collection]) ? snapshot.collections[collection] : [];
  const existing = docs.find((item) => item.id === id);
  if (!existing) {
    response.status(404).json({ message: "document not found" });
    return;
  }

  response.json(existing);
});

app.post("/api/:collection", (request, response) => {
  const { collection } = request.params;
  if (!ensureCollectionExists(collection)) {
    response.status(404).json({ message: "collection not found" });
    return;
  }

  const body = request.body;
  if (!isRecord(body)) {
    response.status(400).json({ message: "invalid document body" });
    return;
  }

  const validationError = validateDocument(collection, body);
  if (validationError) {
    response.status(422).json({ message: validationError });
    return;
  }

  const snapshot = store.read();
  const now = new Date().toISOString();
  const nextDoc = {
    ...body,
    id: randomUUID(),
    createdAt: now,
    updatedAt: now,
  };
  snapshot.collections[collection] = [...(snapshot.collections[collection] ?? []), nextDoc];
  store.write(snapshot);

  response.status(201).json(nextDoc);
});

app.patch("/api/:collection/:id", (request, response) => {
  const { collection, id } = request.params;
  if (!ensureCollectionExists(collection)) {
    response.status(404).json({ message: "collection not found" });
    return;
  }

  const body = request.body;
  if (!isRecord(body)) {
    response.status(400).json({ message: "invalid document body" });
    return;
  }

  const snapshot = store.read();
  const docs = Array.isArray(snapshot.collections[collection]) ? snapshot.collections[collection] : [];
  const index = docs.findIndex((item) => item.id === id);
  if (index < 0) {
    response.status(404).json({ message: "document not found" });
    return;
  }

  const previous = docs[index];
  const merged = mergeDocument(previous, body);
  merged.updatedAt = new Date().toISOString();

  const validationError = validateDocument(collection, merged);
  if (validationError) {
    response.status(422).json({ message: validationError });
    return;
  }

  const nextDocs = [...docs];
  nextDocs[index] = merged;
  snapshot.collections[collection] = nextDocs;
  store.write(snapshot);

  response.json(merged);
});

app.use((request, response) => {
  response.status(404).json({ message: `route not found: ${request.path}` });
});

app.listen(payloadConfig.port, () => {
  // eslint-disable-next-line no-console
  console.log(`[payload-cms] server started at http://localhost:${payloadConfig.port}`);
  // eslint-disable-next-line no-console
  console.log(`[payload-cms] collections: ${collectionValues.join(", ")}`);
});
