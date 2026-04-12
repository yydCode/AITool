import type { Metadata } from "next";

import config from "@payload-config";
import { NotFoundPage, generatePageMetadata } from "@payloadcms/next/views";

import { importMap } from "../importMap";

type NotFoundArgs = {
  params: Promise<{ segments: string[] }>;
  searchParams: Promise<Record<string, string | string[]>>;
};

export const generateMetadata = ({ params, searchParams }: NotFoundArgs): Promise<Metadata> => {
  return generatePageMetadata({
    config,
    params,
    searchParams,
  });
};

export default function NotFound({ params, searchParams }: NotFoundArgs) {
  return NotFoundPage({
    config,
    params,
    searchParams,
    importMap,
  });
}
