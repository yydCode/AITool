# Homepage Incremental Optimization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refine the current homepage in-place so the hero is shorter and more product-focused, the showcase reads like a result stage instead of a tool carousel, and all homepage navigation consistently points users into `/workspace`.

**Architecture:** Keep the existing homepage section order and component boundaries, but tighten copy in `v0-content`, update the `HomePageView`/`HomeHeroShowcase` presentation hierarchy, and align header/footer links with the real workspace route. Validate the copy contract with unit tests and the rendered homepage behavior with Playwright.

**Tech Stack:** Next.js 16, React 19, TypeScript, Vitest, Testing Library, Playwright

---

## File Structure

- Modify: `frontend/src/config/v0-content.ts`
  - Homepage copy source for hero, feature grid, examples, final CTA, and footer navigation labels/links.
- Create: `frontend/src/config/__tests__/v0-content-homepage.test.ts`
  - Contract tests for homepage copy and workspace-targeting links.
- Modify: `frontend/src/components/marketing/page-views.tsx`
  - Homepage hero rendering order, CTA emphasis, and section heading wording.
- Modify: `frontend/src/components/marketing/home-hero-showcase.tsx`
  - Showcase framing, mobile height, inactive item readability, and result-stage copy.
- Modify: `frontend/src/components/layout/site-header.tsx`
  - Mobile authenticated “workspace” entry should target `/workspace`.
- Modify: `frontend/src/components/layout/site-footer.tsx`
  - Keep existing component structure; behavior changes should come from updated footer copy config only.
- Modify: `frontend/e2e/verify-ui.spec.ts`
  - Homepage assertions for CTA and footer workspace links, plus regression coverage for the hero/showcase changes.
- Modify: `docs/project-memory/entries/2026-04-27.md`
  - Append the eventual implementation record after code lands.
- Modify: `docs/project-memory/MEMORY.md`
  - Refresh latest-entry index after implementation.

### Task 1: Tighten homepage copy and route contracts

**Files:**
- Create: `frontend/src/config/__tests__/v0-content-homepage.test.ts`
- Modify: `frontend/src/config/v0-content.ts`

- [ ] **Step 1: Write the failing copy contract test**

```ts
import { describe, expect, it } from "vitest";

import { getV0SiteCopy } from "@/config/v0-content";

describe("homepage copy contract", () => {
  it("keeps zh-CN hero and feature copy product-facing", () => {
    const home = getV0SiteCopy("zh-CN").home;

    expect(home.title).not.toContain("V0 风格");
    expect(home.description).toContain("工作台");
    expect(home.bentoTitle).not.toContain("5 个图片工具");
    expect(home.primaryCta.href).toBe("/workspace");
  });

  it("keeps footer workspace links aligned to the real workspace route", () => {
    const footerColumns = getV0SiteCopy("zh-CN").footer.columns;
    const workspaceLinks = footerColumns
      .flatMap((column) => column.links)
      .filter((link) => link.label === "工作台" || link.label === "快速开始");

    expect(workspaceLinks.map((link) => link.href)).toEqual(["/workspace", "/workspace"]);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `cd frontend && npx vitest run src/config/__tests__/v0-content-homepage.test.ts`

Expected: FAIL because the current `home.title` contains `V0 风格`, the `bentoTitle` still talks about “5 个图片工具”, and the homepage/footer workspace links still resolve to `/tools`.

- [ ] **Step 3: Update the homepage copy and footer link config**

```ts
home: {
  badge: "AI 图片工作流",
  title: "更快把图片整理成可直接投入业务的结果",
  description: "用统一工作台完成上传、执行、对比和下载，让清理、修复、放大和场景重设走同一条路径。",
  primaryCta: { label: "打开工作台", href: "/workspace" },
  secondaryCta: { label: "查看案例", href: "/tools" },
  bentoTitle: "把图片处理路径收紧，反而更容易快速产出可用结果",
  bentoDescription: "首页先帮助用户理解结果和路径，再把真正的任务执行收敛到统一工作台中。",
  toolSectionTitle: "按任务进入，而不是先记一堆工具名",
  toolSectionDescription: "每个入口都导向同一个工作台，只是默认任务模式不同。",
  examplesTitle: "先看结果质感，再决定要不要马上进入工作台",
  examplesDescription: "案例负责建立信任，不负责替代真实执行界面。",
  finalTitle: "准备好之后，直接进入工作台处理当前最重要的图片任务",
  finalDescription: "首页负责说明结果与路径，真正的生产动作都留在工作台中完成。",
},
```

```ts
footer: {
  columns: [
    {
      title: "产品",
      links: [
        { label: "首页", href: "/" },
        { label: "功能", href: "/tools" },
        { label: "价格", href: "/pricing" },
        { label: "工作台", href: "/workspace" },
      ],
    },
    {
      title: "资源",
      links: [
        { label: "快速开始", href: "/workspace" },
        { label: "背景移除", href: "/tools/background-remover" },
        { label: "魔法橡皮擦", href: "/tools/magic-eraser" },
        { label: "图像放大", href: "/tools/image-upscaler" },
      ],
    },
  ],
},
```

- [ ] **Step 4: Run the copy contract test to verify it passes**

Run: `cd frontend && npx vitest run src/config/__tests__/v0-content-homepage.test.ts`

Expected: PASS with 2 tests passed.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/config/v0-content.ts frontend/src/config/__tests__/v0-content-homepage.test.ts
git commit -m "feat: tighten homepage copy contract"
```

### Task 2: Reframe the hero and showcase around results

**Files:**
- Modify: `frontend/src/components/marketing/page-views.tsx`
- Modify: `frontend/src/components/marketing/home-hero-showcase.tsx`
- Test: `frontend/src/components/marketing/__tests__/home-hero-showcase.test.tsx`

- [ ] **Step 1: Write the failing showcase framing test**

```ts
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HomeHeroShowcase } from "@/components/marketing/home-hero-showcase";

describe("HomeHeroShowcase", () => {
  it("renders the homepage stage framing copy and all workspace entry links", () => {
    render(<HomeHeroShowcase locale="zh-CN" />);

    expect(screen.getByText("先用首页把结果感讲清楚，再让用户进入真实工具流")).toBeInTheDocument();
    expect(screen.getByText("公开页保持克制和高级感，真正的执行动作放进更聚焦的工作台页面。")).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(5);
  });
});
```

- [ ] **Step 2: Run the showcase test to verify it fails**

Run: `cd frontend && npx vitest run src/components/marketing/__tests__/home-hero-showcase.test.tsx`

Expected: FAIL because the current showcase does not render `stageTitle` or `stageDescription`.

- [ ] **Step 3: Update the homepage hero hierarchy in `page-views.tsx`**

```tsx
<Reveal eager className="mx-auto max-w-4xl space-y-5 text-center">
  <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-4 py-2 text-sm text-zinc-300">
    <Sparkles className="h-4 w-4 text-cyan-300" />
    <span>{siteCopy.home.badge}</span>
  </div>
  <h1
    className="mx-auto max-w-[900px] text-balance text-4xl font-bold tracking-[-0.06em] text-white sm:text-5xl lg:text-6xl"
    style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}
  >
    {siteCopy.home.title}
  </h1>
  <p className="mx-auto max-w-2xl text-base leading-7 text-zinc-400 sm:text-lg">
    {siteCopy.home.description}
  </p>
  <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
    <Link href={resolveWorkspaceEntryHref(locale, siteCopy.home.primaryCta.href)} className="v0-btn v0-btn-primary px-8 py-3 text-base">
      {siteCopy.home.primaryCta.label}
      <ArrowRight className="h-4 w-4" />
    </Link>
    <Link href={resolveLocalizedHref(locale, siteCopy.home.secondaryCta.href)} className="v0-btn v0-btn-secondary px-7 py-3 text-base">
      {siteCopy.home.secondaryCta.label}
    </Link>
  </div>
</Reveal>
```

- [ ] **Step 4: Rework `HomeHeroShowcase` into a result-stage layout**

```tsx
const homeCopy = getV0SiteCopy(locale).home;

return (
  <div
    data-testid="homepage-hero-showcase"
    className="v0-gradient-border v0-grid-backdrop rounded-[40px] border border-white/10 bg-[linear-gradient(180deg,rgba(13,17,26,0.84),rgba(9,13,20,0.96))] p-4 shadow-[0_40px_110px_-64px_rgba(0,0,0,0.72)] backdrop-blur-2xl lg:p-6"
  >
    <div className="grid gap-6 lg:grid-cols-[1.12fr_0.88fr] lg:items-center">
      <div className="space-y-4">
        <div className="space-y-2 px-2">
          <p className="v0-eyebrow">{homeCopy.stageTitle}</p>
          <h2
            className="max-w-[520px] text-3xl font-semibold leading-[1] tracking-[-0.06em] text-white sm:text-[2.6rem]"
            style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}
          >
            {activeTool.title}
          </h2>
          <p className="max-w-[520px] text-sm leading-7 text-zinc-400 sm:text-base">{homeCopy.stageDescription}</p>
        </div>

        <div onMouseEnter={() => setAutoplayPaused(true)} onMouseLeave={() => setAutoplayPaused(false)}>
          <div className="relative aspect-[1.42/1] overflow-hidden rounded-[30px]">
            {/* existing image transition block kept intact */}
          </div>
          <div className="mt-4 flex items-center justify-center gap-2">
            {/* existing slide buttons kept intact */}
          </div>
        </div>
      </div>

      <div className="rounded-[28px] border border-white/6 bg-white/[0.02] p-3">
        <div className="space-y-2">
          {tools.map((tool, index) => {
            const isActive = index === visibleIndex;
            return (
              <Link
                key={tool.slug}
                href={buildWorkspaceToolHref(locale, tool.slug)}
                className="group flex items-center justify-between rounded-[18px] px-4 py-3 transition-all duration-200 hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/40"
                aria-current={isActive ? "true" : undefined}
              >
                <span className={isActive ? "text-2xl font-semibold tracking-[-0.04em] text-white" : "text-xl font-medium tracking-[-0.03em] text-zinc-400 group-hover:text-zinc-200"}>
                  {tool.title}
                </span>
                <span className={isActive ? "text-sm text-zinc-300" : "text-sm text-zinc-500"}>{isActive ? "当前预览" : "进入工作台"}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  </div>
);
```

- [ ] **Step 5: Run the showcase test to verify it passes**

Run: `cd frontend && npx vitest run src/components/marketing/__tests__/home-hero-showcase.test.tsx`

Expected: PASS with the stage framing copy rendered and 5 workspace entry links visible.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/marketing/page-views.tsx frontend/src/components/marketing/home-hero-showcase.tsx frontend/src/components/marketing/__tests__/home-hero-showcase.test.tsx
git commit -m "feat: reframe homepage hero showcase"
```

### Task 3: Align workspace entry links and regression coverage

**Files:**
- Modify: `frontend/src/components/layout/site-header.tsx`
- Modify: `frontend/e2e/verify-ui.spec.ts`
- Test: `frontend/e2e/verify-ui.spec.ts`

- [ ] **Step 1: Add failing Playwright assertions for homepage workspace links**

```ts
test("首页主 CTA 与页脚工作台入口都指向独立 workspace", async ({ page }) => {
  await page.goto("/zh-cn");

  await expect(page.getByRole("link", { name: "打开工作台" }).first()).toHaveAttribute("href", "/zh-cn/workspace");
  await expect(page.getByRole("link", { name: "工作台" }).last()).toHaveAttribute("href", "/zh-cn/workspace");
});
```

- [ ] **Step 2: Run the Playwright assertion to verify it fails**

Run: `cd frontend && PORT=3210 PLAYWRIGHT_BASE_URL=http://localhost:3210 npx start-server-and-test 'npm run build && npm run start' http://localhost:3210 'playwright test e2e/verify-ui.spec.ts -g "首页主 CTA 与页脚工作台入口都指向独立 workspace"'`

Expected: FAIL because the footer and mobile header workspace links still render `/zh-cn/tools`.

- [ ] **Step 3: Update the mobile header workspace link**

```tsx
<Link href={localizePath(locale, "/workspace")} onClick={onNavigate} className="v0-btn v0-btn-secondary justify-center">
  {copy.workspaceLabel}
</Link>
```

- [ ] **Step 4: Keep the new Playwright regression and run the full homepage/UI checks**

Run: `cd frontend && npm run check:test`

Expected: PASS with Vitest green, including the new homepage copy/showcase tests.

Run: `cd frontend && PORT=3210 PLAYWRIGHT_BASE_URL=http://localhost:3210 npx start-server-and-test 'npm run build && npm run start' http://localhost:3210 'playwright test e2e/verify-ui.spec.ts'`

Expected: PASS with homepage, pricing, tools, workspace, auth, and homepage workspace-link regressions all green.

- [ ] **Step 5: Update project memory after implementation**

```md
## 2026-04-27  HH:MM | 首页按真实浏览反馈完成增量优化

记录时间: 2026-04-27  HH:MM
记录范围: frontend,docs
记录主题: 首页按真实浏览反馈完成增量优化
记录标识: homepage-incremental-optimization-implementation

### 变更摘要

基于真实首页浏览结果，完成 Hero 文案收束、Showcase 结果舞台化、页脚工作台路径统一和回归测试补强。
```

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/layout/site-header.tsx frontend/e2e/verify-ui.spec.ts docs/project-memory/entries/2026-04-27.md docs/project-memory/MEMORY.md
git commit -m "feat: align homepage workspace entry points"
```

## Self-Review

### Spec coverage

- Hero 文案压缩与 CTA 主次收束: Task 1 + Task 2
- Showcase 高度、对比度、结果舞台 framing: Task 2
- `Feature / Tool set / Examples` 去重所需的 copy 收束: Task 1
- 页脚与 workspace 路径统一: Task 1 + Task 3
- 回归测试与验证链路: Task 1 + Task 2 + Task 3

### Placeholder scan

- No `TODO` / `TBD` placeholders remain in implementation steps.
- Remaining `HH:MM` appears only inside the memory-entry template that must be filled with the actual implementation timestamp during execution.

### Type consistency

- Homepage copy continues to come from `getV0SiteCopy(locale).home`.
- `HomeHeroShowcase` still accepts `{ locale }: { locale: Locale }`.
- Workspace-targeting links use `"/workspace"` in config and `localizePath(locale, "/workspace")` in direct component links.
