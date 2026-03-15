import { describe, it, expect } from "vitest";


// 单纯为了跑通基础的 Vitest 环境测试架构
describe("前端环境测试验证", () => {
  it("基础的算术和环境", () => {
    expect(1 + 1).toBe(2);
  });
});
