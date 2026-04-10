import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

/**
 * 统一的轻量持久层。
 *
 * 设计意图：
 * 1. 当前阶段优先保证“仓库内可跑通”，因此使用单文件 JSON 存储，
 *    降低外部依赖（Mongo/Postgres）引入成本。
 * 2. 通过原子写入（先写临时文件再 rename）避免并发写损坏。
 */
export class JsonStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.absolutePath = path.resolve(process.cwd(), filePath);
    this.tempPath = `${this.absolutePath}.tmp`;
    this._ensureDirectory();
    this._ensureFile();
  }

  _ensureDirectory() {
    mkdirSync(path.dirname(this.absolutePath), { recursive: true });
  }

  _ensureFile() {
    try {
      readFileSync(this.absolutePath, "utf-8");
    } catch {
      this.write({ collections: {}, adminUsers: {} });
    }
  }

  read() {
    try {
      const raw = readFileSync(this.absolutePath, "utf-8");
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        return { collections: {}, adminUsers: {} };
      }
      const collections = parsed.collections && typeof parsed.collections === "object" ? parsed.collections : {};
      const adminUsers = parsed.adminUsers && typeof parsed.adminUsers === "object" ? parsed.adminUsers : {};
      return { collections, adminUsers };
    } catch {
      return { collections: {}, adminUsers: {} };
    }
  }

  write(nextValue) {
    const serialized = JSON.stringify(nextValue, null, 2);
    writeFileSync(this.tempPath, serialized, "utf-8");
    renameSync(this.tempPath, this.absolutePath);
  }
}
