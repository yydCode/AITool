import type { BackofficeRole } from "@/types/backoffice";

export type BackofficeModuleKey =
  | "overview"
  | "content"
  | "seo"
  | "products"
  | "runtime_config"
  | "ops"
  | "billing"
  | "compliance"
  | "audit"
  | "access";

export interface BackofficeModulePermission {
  read: boolean;
  write: boolean;
}

const ROLE_PERMISSIONS: Record<BackofficeRole, Record<BackofficeModuleKey, BackofficeModulePermission>> = {
  admin: {
    overview: { read: true, write: false },
    content: { read: true, write: true },
    seo: { read: true, write: true },
    products: { read: true, write: true },
    runtime_config: { read: true, write: true },
    ops: { read: true, write: true },
    billing: { read: true, write: false },
    compliance: { read: true, write: true },
    audit: { read: true, write: false },
    access: { read: true, write: true },
  },
};

export function resolveBackofficeRole(rawCmsRole: string | undefined): BackofficeRole {
  void rawCmsRole;
  return "admin";
}

export function canReadModule(role: BackofficeRole, module: BackofficeModuleKey): boolean {
  return ROLE_PERMISSIONS[role][module].read;
}

export function canWriteModule(role: BackofficeRole, module: BackofficeModuleKey): boolean {
  return ROLE_PERMISSIONS[role][module].write;
}

export function listVisibleModules(role: BackofficeRole): BackofficeModuleKey[] {
  return (Object.keys(ROLE_PERMISSIONS[role]) as BackofficeModuleKey[]).filter((module) =>
    ROLE_PERMISSIONS[role][module].read,
  );
}
