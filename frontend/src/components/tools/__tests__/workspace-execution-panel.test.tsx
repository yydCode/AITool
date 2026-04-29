import { render, screen } from "@testing-library/react";
import type { ImgHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";

import { WorkspaceExecutionPanel } from "@/components/tools/figma-workspace/WorkspaceExecutionPanel";
import type { CapabilityDetail } from "@/types/contracts";

vi.mock("next/image", () => ({
  default: ({
    alt,
    src,
    loader,
    fill,
    unoptimized,
    ...props
  }: ImgHTMLAttributes<HTMLImageElement> & {
    src: string;
    loader?: unknown;
    fill?: boolean;
    unoptimized?: boolean;
  }) => {
    void loader;
    void fill;
    void unoptimized;
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt={alt ?? ""} src={src} {...props} />;
  },
}));

const generateCapability: CapabilityDetail = {
  slug: "generate",
  name: "Generate",
  description: "Create new image variations.",
  category: "image",
  mode: "generate",
  is_active: true,
  sort_order: 1,
  input_schema: {},
  ui_schema: {},
  default_model: "gpt-image-2",
};

describe("WorkspaceExecutionPanel", () => {
  it("renders the core workspace sections in desktop mode", () => {
    render(<WorkspaceExecutionPanel density="regular" viewportMode="desktop" locale="zh-CN" tool={generateCapability} />);

    expect(screen.getByText("Canvas")).toBeInTheDocument();
    expect(screen.getByText("Inputs")).toBeInTheDocument();
    expect(screen.getByText("Prompt")).toBeInTheDocument();
    expect(screen.getByText("Run Settings")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generate Image" })).toBeInTheDocument();
  });

  it("keeps the compact action layout available on mobile mode", () => {
    render(<WorkspaceExecutionPanel density="compact" viewportMode="mobile" locale="zh-CN" tool={generateCapability} />);

    expect(screen.getByTestId("figma-workspace-execution-panel")).toHaveAttribute("data-workspace-layout", "mobile");
    expect(screen.getByRole("button", { name: "Download" })).toBeInTheDocument();
  });
});
