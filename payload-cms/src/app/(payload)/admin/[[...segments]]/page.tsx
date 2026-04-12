import type { Metadata } from "next";

import config from "@payload-config";
import { RootPage, generatePageMetadata } from "@payloadcms/next/views";

import { importMap } from "../importMap";

type PageArgs = {
  params: Promise<{ segments: string[] }>;
  searchParams: Promise<Record<string, string | string[]>>;
};

export const generateMetadata = ({ params, searchParams }: PageArgs): Promise<Metadata> => {
  return generatePageMetadata({
    config,
    params,
    searchParams,
  });
};

export default function Page({ params, searchParams }: PageArgs) {
  return RootPage({
    config,
    params,
    searchParams,
    importMap,
  });
}
