import type { BackofficeRole } from "@/types/backoffice";

export type BackofficeModuleKey =
  | "overview"
  | "content"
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
  owner: {
    overview: { read: true, write: false },
    content: { read: true, write: true },
    ops: { read: true, write: true },
    billing: { read: true, write: false },
    compliance: { read: true, write: true },
    audit: { read: true, write: false },
    access: { read: true, write: true },
  },
  editor: {
    overview: { read: true, write: false },
    content: { read: true, write: true },
    ops: { read: true, write: true },
    billing: { read: true, write: false },
    compliance: { read: false, write: false },
    audit: { read: true, write: false },
    access: { read: false, write: false },
  },
  analyst: {
    overview: { read: true, write: false },
    content: { read: false, write: false },
    ops: { read: false, write: false },
    billing: { read: true, write: false },
    compliance: { read: false, write: false },
    audit: { read: true, write: false },
    access: { read: false, write: false },
  },
};

export function resolveBackofficeRole(rawCmsRole: string | undefined): BackofficeRole {
  const normalized = (rawCmsRole ?? "").toLowerCase().trim();
  if (normalized === "admin" || normalized === "owner") {
    return "owner";
  }
  if (normalized === "analyst" || normalized === "seo") {
    return "analyst";
  }
  return "editor";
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
