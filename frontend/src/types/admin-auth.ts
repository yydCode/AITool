export interface AdminProfileDTO {
  id: string;
  email: string;
  name: string;
  role: "owner" | "editor" | "analyst";
  is_active: boolean;
  linked_user_id: string | null;
  last_login_at: string | null;
  created_at: string;
}

export interface AdminSessionDTO {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  profile: AdminProfileDTO;
}

export interface AdminLoginPayload {
  email: string;
  password: string;
}

export interface AdminRefreshPayload {
  refresh_token: string;
  device_id: string;
}

export interface AdminLogoutPayload {
  refresh_token: string;
}

export interface AdminSessionStateResponse {
  profile: AdminProfileDTO;
}
