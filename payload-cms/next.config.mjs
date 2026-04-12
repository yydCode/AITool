import path from "node:path";
import { fileURLToPath } from "node:url";

import { withPayload } from "@payloadcms/next/withPayload";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

/**
 * Payload 官方 Next 集成配置：
 * 1. 通过 withPayload 注入 Admin 与 REST 所需的运行时能力；
 * 2. 打开本地图片 API 路径白名单，避免后台媒体预览被 Next image 拦截。
 */
const nextConfig = {
  images: {
    localPatterns: [
      {
        pathname: "/api/media/file/**",
      },
    ],
  },
  turbopack: {
    root: path.resolve(dirname),
  },
};

export default withPayload(nextConfig, {
  devBundleServerPackages: false,
});
