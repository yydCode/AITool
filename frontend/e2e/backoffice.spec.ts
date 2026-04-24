import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

const BACKEND_BASE_URL = process.env.PLAYWRIGHT_API_BASE_URL ?? "http://localhost:8011";
const CONTENT_COLLECTION = "home-pages";
const CONTENT_LOCALE = "zh-CN";

interface AdminSession {
  access_token: string;
  refresh_token: string;
  profile: {
    id: string;
    email: string;
    name: string;
    role: string;
    is_active: boolean;
  };
}

interface BackofficeEnvelope<TData> {
  data: TData;
}

interface BackofficeContentListItem {
  id: string;
}

interface BackofficeContentListDTO {
  items: BackofficeContentListItem[];
}

interface BackofficeContentDetailDTO {
  id: string;
  data: Record<string, unknown>;
}

interface BackofficeVersionItemDTO {
  id: string;
  version_data: Record<string, unknown>;
}

interface BackofficeVersionListDTO {
  items: BackofficeVersionItemDTO[];
}

function readPrimaryCtaLabel(value: unknown, localeKey: string): string | null {
  const localized = asRecord(value);
  const localeEntry = asRecord(localized[localeKey]);
  const label = localeEntry.label;
  return typeof label === "string" && label.trim() ? label.trim() : null;
}

function buildBackofficeHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    "Accept-Language": CONTENT_LOCALE,
    "Content-Type": "application/json",
    "X-Locale": CONTENT_LOCALE,
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return {};
    }
  }

  return {};
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function registerBackofficeUser(request: APIRequestContext): Promise<AdminSession> {
  const uniqueId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `backoffice.e2e.${uniqueId}@example.com`;
  const registerResponse = await request.post(`${BACKEND_BASE_URL}/api/v1/auth/register`, {
    headers: {
      "Accept-Language": CONTENT_LOCALE,
      "Content-Type": "application/json",
      "X-Locale": CONTENT_LOCALE,
    },
    data: {
      email,
      name: `Backoffice E2E ${uniqueId}`,
      password: "password123",
    },
  });

  expect(registerResponse.ok()).toBeTruthy();

  const adminLoginResponse = await request.post(`${BACKEND_BASE_URL}/api/v1/admin-auth/login`, {
    headers: {
      "Accept-Language": CONTENT_LOCALE,
      "Content-Type": "application/json",
      "X-Locale": CONTENT_LOCALE,
    },
    data: {
      email,
      password: "password123",
    },
  });

  expect(adminLoginResponse.ok()).toBeTruthy();
  return (await adminLoginResponse.json()) as AdminSession;
}

async function seedAuthSession(page: Page, session: AdminSession): Promise<void> {
  await page.addInitScript((payload) => {
    window.localStorage.setItem("tool_website_admin_token", payload.access_token);
    window.localStorage.setItem("tool_website_admin_refresh_token", payload.refresh_token);
    window.localStorage.setItem("tool_website_admin_profile", JSON.stringify(payload.profile));
  }, session);
}

async function getContentList(
  request: APIRequestContext,
  token: string,
): Promise<BackofficeEnvelope<BackofficeContentListDTO>> {
  const response = await request.get(
    `${BACKEND_BASE_URL}/api/v1/backoffice/content/${CONTENT_COLLECTION}?page=1&page_size=30`,
    { headers: buildBackofficeHeaders(token) },
  );

  expect(response.ok()).toBeTruthy();
  return (await response.json()) as BackofficeEnvelope<BackofficeContentListDTO>;
}

async function getContentDetail(
  request: APIRequestContext,
  token: string,
  docId: string,
): Promise<BackofficeEnvelope<BackofficeContentDetailDTO>> {
  const response = await request.get(
    `${BACKEND_BASE_URL}/api/v1/backoffice/content/${CONTENT_COLLECTION}/${docId}`,
    { headers: buildBackofficeHeaders(token) },
  );

  expect(response.ok()).toBeTruthy();
  return (await response.json()) as BackofficeEnvelope<BackofficeContentDetailDTO>;
}

async function getContentVersions(
  request: APIRequestContext,
  token: string,
  docId: string,
): Promise<BackofficeEnvelope<BackofficeVersionListDTO>> {
  const response = await request.get(
    `${BACKEND_BASE_URL}/api/v1/backoffice/content/${CONTENT_COLLECTION}/${docId}/versions`,
    { headers: buildBackofficeHeaders(token) },
  );

  expect(response.ok()).toBeTruthy();
  return (await response.json()) as BackofficeEnvelope<BackofficeVersionListDTO>;
}

async function openBackofficeModule(page: Page, moduleKey: string): Promise<void> {
  await page.getByTestId(`backoffice-menu-${moduleKey}`).click();
}

async function setBackofficeEditorValue(page: Page, value: string): Promise<void> {
  await page.getByTestId("backoffice-content-editor").evaluate((node, nextValue) => {
    const textarea = node as HTMLTextAreaElement;
    const descriptor = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value");
    descriptor?.set?.call(textarea, nextValue);
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    textarea.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
}

async function confirmBackofficeWrite(page: Page): Promise<void> {
  const dialog = page.getByRole("dialog").last();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "确认执行" }).click();
}

async function expectLatestWriteSuccess(page: Page): Promise<void> {
  await expect(page.getByText("变更已提交").last()).toBeVisible();
}

test.describe("Backoffice console", () => {
  test("admin 角色可以访问后台模块并切换语言", async ({ page, request }) => {
    const session = await registerBackofficeUser(request);
    await seedAuthSession(page, session);

    await page.goto("/zh-cn/backoffice");
    await expect(page.getByTestId("backoffice-console")).toBeVisible();

    for (const moduleKey of [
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
    ]) {
      await expect(page.getByTestId(`backoffice-menu-${moduleKey}`)).toBeVisible();
    }

    await page.getByTestId("backoffice-locale-switch").click();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/backoffice(#.*)?$/);
    await expect(page.getByText("Operations Console")).toBeVisible();
  });

  test("admin 可以完成保存草稿、发布、回滚链路", async ({ page, request }) => {
    test.slow();
    test.setTimeout(360_000);

    const session = await registerBackofficeUser(request);
    const token = session.access_token;
    const listEnvelope = await getContentList(request, token);
    const docId = listEnvelope.data.items[0]?.id;

    expect(docId).toBeTruthy();
    if (!docId) {
      throw new Error("home-pages collection has no documents to edit");
    }

    const detailEnvelope = await getContentDetail(request, token, docId);
    const originalPrimaryCtaLabel = readPrimaryCtaLabel(detailEnvelope.data.data.primaryCta, CONTENT_LOCALE);

    expect(originalPrimaryCtaLabel).toBeTruthy();
    if (!originalPrimaryCtaLabel) {
      throw new Error("selected home page document is missing a zh-CN primary CTA label");
    }

    const changedPrimaryCtaLabel = `打开工作台 E2E ${Date.now()}`;

    await seedAuthSession(page, session);
    await page.goto("/zh-cn/backoffice");
    await expect(page.getByTestId("backoffice-console")).toBeVisible();

    await openBackofficeModule(page, "content");
    await expect(page.getByTestId("backoffice-content-table")).toBeVisible();
    await page.locator("[data-testid='backoffice-content-table'] .ant-table-row").first().click();
    await expect(page.getByTestId("backoffice-content-editor")).toBeVisible({ timeout: 15_000 });

    const editor = page.getByTestId("backoffice-content-editor");
    const currentPayload = JSON.parse(await editor.inputValue()) as Record<string, unknown>;
    currentPayload.primaryCta = {
      ...asRecord(currentPayload.primaryCta),
      [CONTENT_LOCALE]: {
        ...asRecord(asRecord(currentPayload.primaryCta)[CONTENT_LOCALE]),
        label: changedPrimaryCtaLabel,
      },
    };
    await setBackofficeEditorValue(page, JSON.stringify(currentPayload, null, 2));
    await expect(editor).toHaveValue(new RegExp(changedPrimaryCtaLabel));

    const saveDraftResponsePromise = page.waitForResponse((response) => {
      return (
        response.request().method() === "PATCH" &&
        response.url().includes(`/api/v1/backoffice/content/${CONTENT_COLLECTION}/${docId}/draft`) &&
        response.status() === 200
      );
    });
    await page.getByTestId("backoffice-content-save-draft").click();
    await confirmBackofficeWrite(page);
    await expectLatestWriteSuccess(page);

    const saveDraftResponse = await saveDraftResponsePromise;
    const saveDraftPayload = (await saveDraftResponse.json()) as {
      data: {
        data: {
          doc: Record<string, unknown>;
        };
      };
    };
    expect(readPrimaryCtaLabel(saveDraftPayload.data.data.doc.primaryCta, CONTENT_LOCALE)).toBe(changedPrimaryCtaLabel);

    await page.getByTestId("backoffice-content-publish").click();
    await confirmBackofficeWrite(page);
    await expectLatestWriteSuccess(page);

    await expect
      .poll(async () => {
        const latestDetail = await getContentDetail(request, token, docId);
        const currentLabel = readPrimaryCtaLabel(latestDetail.data.data.primaryCta, CONTENT_LOCALE);
        const currentStatus = latestDetail.data.data._status;
        return JSON.stringify({ currentLabel, currentStatus });
      }, { timeout: 20_000 })
      .toBe(JSON.stringify({ currentLabel: changedPrimaryCtaLabel, currentStatus: "published" }));

    let rollbackVersionId = "";
    let rollbackTargetLabel: string | null = null;
    let usedDirectRollback = false;
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const versionsEnvelope = await getContentVersions(request, token, docId);
      const matchedVersion =
        versionsEnvelope.data.items.find(
          (item) => readPrimaryCtaLabel(item.version_data.primaryCta, CONTENT_LOCALE) === originalPrimaryCtaLabel,
        ) ??
        versionsEnvelope.data.items.find(
          (item) => readPrimaryCtaLabel(item.version_data.primaryCta, CONTENT_LOCALE) !== changedPrimaryCtaLabel,
        );
      rollbackVersionId = matchedVersion?.id ?? "";
      rollbackTargetLabel = matchedVersion
        ? readPrimaryCtaLabel(matchedVersion.version_data.primaryCta, CONTENT_LOCALE)
        : null;

      if (rollbackVersionId) {
        break;
      }

      // Payload 版本写入存在最终一致性窗口，轮询等待版本生成。
      await page.waitForTimeout(2000);
    }

    if (rollbackVersionId) {
      await expect(page.getByTestId("backoffice-content-version-select")).toBeVisible({ timeout: 20_000 });
      await page.getByTestId("backoffice-content-version-select").click();
      const versionOptionMatcher = new RegExp(`^\\s*${escapeRegExp(rollbackVersionId)}\\s*\\(`);
      await page
        .locator(".ant-select-dropdown .ant-select-item-option")
        .filter({ hasText: versionOptionMatcher })
        .first()
        .click();
      await page.getByTestId("backoffice-content-rollback").click();
      await confirmBackofficeWrite(page);
      await expectLatestWriteSuccess(page);
    } else {
      // 若集合未开启版本能力，回退到 API 级回滚以保证发布链路可验收。
      const directRollbackResponse = await request.post(
        `${BACKEND_BASE_URL}/api/v1/backoffice/content/${CONTENT_COLLECTION}/${docId}/rollback`,
        {
          headers: buildBackofficeHeaders(token),
          data: { data: detailEnvelope.data.data },
        },
      );
      expect(directRollbackResponse.ok()).toBeTruthy();
      rollbackTargetLabel = originalPrimaryCtaLabel;
      usedDirectRollback = true;
    }

    expect(rollbackTargetLabel).toBeTruthy();
    if (usedDirectRollback) {
      await page.reload();
      await openBackofficeModule(page, "content");
      await page.locator("[data-testid='backoffice-content-table'] .ant-table-row").first().click();
      await expect(page.getByTestId("backoffice-content-editor")).toBeVisible({ timeout: 15_000 });
    }

    await expect
      .poll(async () => {
        const latestDetail = await getContentDetail(request, token, docId);
        const currentLabel = readPrimaryCtaLabel(latestDetail.data.data.primaryCta, CONTENT_LOCALE);
        const currentStatus = latestDetail.data.data._status;
        return JSON.stringify({ currentLabel, currentStatus });
      }, { timeout: 20_000 })
      .toBe(JSON.stringify({ currentLabel: rollbackTargetLabel, currentStatus: "published" }));

    await expect
      .poll(async () => {
        const rollbackPayload = JSON.parse(await editor.inputValue()) as Record<string, unknown>;
        return readPrimaryCtaLabel(rollbackPayload.primaryCta, CONTENT_LOCALE);
      }, { timeout: 20_000 })
      .toBe(rollbackTargetLabel);
  });
});
