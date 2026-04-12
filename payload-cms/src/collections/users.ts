import type { Access, CollectionConfig } from "payload";

const isLoggedIn: Access = ({ req }) => Boolean(req.user);

/**
 * CMS 管理员账号集合（与业务前台用户体系彻底分离）。
 *
 * 设计说明：
 * 1. 该集合仅存储 CMS 管理员，不复用 backend 的业务用户表；
 * 2. 开启 Payload 原生 auth，用于官方 `/admin/login` 登录流程；
 * 3. 通过 `useAPIKey` 预留脚本/API key 接入能力。
 */
export const Users: CollectionConfig = {
  slug: "users",
  admin: {
    useAsTitle: "email",
    defaultColumns: ["email", "name", "role", "updatedAt"],
  },
  auth: {
    useAPIKey: true,
  },
  access: {
    read: isLoggedIn,
    create: isLoggedIn,
    update: isLoggedIn,
    delete: isLoggedIn,
  },
  fields: [
    {
      name: "name",
      label: "管理员名称",
      type: "text",
      required: true,
    },
    {
      name: "role",
      label: "后台角色",
      type: "select",
      required: true,
      defaultValue: "admin",
      options: [
        {
          label: "管理员",
          value: "admin",
        },
        {
          label: "编辑",
          value: "editor",
        },
      ],
    },
  ],
};
