export const PUBLIC_IMAGE_TOOL_SLUGS = [
  "background-remover",
  "image-upscaler",
  "magic-eraser",
  "change-background",
  "watermark-remover",
] as const;

export type PublicImageToolSlug = (typeof PUBLIC_IMAGE_TOOL_SLUGS)[number];

export function isPublicImageToolSlug(slug: string): slug is PublicImageToolSlug {
  return PUBLIC_IMAGE_TOOL_SLUGS.includes(slug as PublicImageToolSlug);
}

export function filterPublicImageTools<T extends { slug: string }>(tools: T[]): T[] {
  return tools.filter((tool) => isPublicImageToolSlug(tool.slug));
}
