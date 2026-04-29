/* eslint-disable @next/next/no-img-element */

import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { HomeHeroShowcase } from "@/components/marketing/home-hero-showcase";
import { getV0SiteCopy, getV0ToolCopy } from "@/config/v0-content";
import { PUBLIC_IMAGE_TOOL_SLUGS } from "@/lib/public-tools";
import { buildWorkspaceToolHref } from "@/lib/workspace-routing";

vi.mock("next/image", () => ({
  default: (imageProps: React.ImgHTMLAttributes<HTMLImageElement> & {
    fill?: boolean;
    priority?: boolean;
    src: string;
    unoptimized?: boolean;
  }) => {
    const { alt, src, fill, priority, unoptimized, ...props } = imageProps;
    void fill;
    void priority;
    void unoptimized;
    return <img alt={alt} src={src} {...props} />;
  },
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe("HomeHeroShowcase", () => {
  it("renders the homepage stage framing copy", () => {
    const copy = getV0SiteCopy("zh-CN");

    render(<HomeHeroShowcase locale="zh-CN" />);

    expect(screen.getByText(copy.home.stageTitle)).toBeInTheDocument();
    expect(screen.getByText(copy.home.stageDescription)).toBeInTheDocument();
  });

  it("switches the active stage content when hovering a different tool entry", () => {
    const initialTool = getV0ToolCopy("zh-CN", "background-remover");
    const targetTool = getV0ToolCopy("zh-CN", "image-upscaler");

    if (!initialTool || !targetTool) {
      throw new Error("Expected zh-CN tool copy to exist for interaction test.");
    }

    render(<HomeHeroShowcase locale="zh-CN" />);

    expect(screen.getByText(initialTool.stageDescription)).toBeInTheDocument();
    expect(screen.getByLabelText(`${initialTool.title} slide 1`)).toBeInTheDocument();

    fireEvent.mouseEnter(screen.getByRole("link", { name: new RegExp(targetTool.title) }));

    expect(screen.getByText(targetTool.stageDescription)).toBeInTheDocument();
    expect(screen.getByLabelText(`${targetTool.title} slide 1`)).toBeInTheDocument();
    expect(screen.queryByLabelText(`${initialTool.title} slide 1`)).not.toBeInTheDocument();
  });

  it("autoplays to the next slide and pauses while a tool entry is hovered", () => {
    const initialTool = getV0ToolCopy("zh-CN", "background-remover");

    if (!initialTool) {
      throw new Error("Expected zh-CN tool copy to exist for autoplay test.");
    }

    vi.useFakeTimers();

    try {
      render(<HomeHeroShowcase locale="zh-CN" />);

      const slide1 = () => screen.getByLabelText(`${initialTool.title} slide 1`);
      const slide2 = () => screen.getByLabelText(`${initialTool.title} slide 2`);
      const initialToolLink = screen.getByRole("link", { name: new RegExp(initialTool.title) });

      expect(slide1()).toHaveClass("w-8", "bg-slate-100");
      expect(slide2()).toHaveClass("w-2", "bg-slate-400/50");

      act(() => {
        vi.advanceTimersByTime(4200);
      });

      expect(slide1()).toHaveClass("w-2", "bg-slate-400/50");
      expect(slide2()).toHaveClass("w-8", "bg-slate-100");

      fireEvent.mouseEnter(initialToolLink);

      act(() => {
        vi.advanceTimersByTime(4200);
      });

      expect(slide1()).toHaveClass("w-8", "bg-slate-100");
      expect(slide2()).toHaveClass("w-2", "bg-slate-400/50");
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps all five workspace entry links available", () => {
    render(<HomeHeroShowcase locale="zh-CN" />);

    for (const slug of PUBLIC_IMAGE_TOOL_SLUGS) {
      const tool = getV0ToolCopy("zh-CN", slug);

      if (!tool) {
        throw new Error(`Expected zh-CN tool copy for ${slug}.`);
      }

      expect(screen.getByRole("link", { name: new RegExp(tool.title) })).toHaveAttribute(
        "href",
        buildWorkspaceToolHref("zh-CN", slug),
      );
    }
  });
});
