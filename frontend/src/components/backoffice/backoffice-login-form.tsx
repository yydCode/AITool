"use client";

import { LockOutlined, MailOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Form, Input, Typography } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { useAdminAuth } from "@/hooks/use-admin-auth";
import { localizePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

interface BackofficeLoginFormProps {
  locale: Locale;
}

interface LoginFormValues {
  email: string;
  password: string;
}

const COPY = {
  "zh-CN": {
    title: "后台管理登录",
    subtitle: "使用独立后台账号登录控制台。",
    submit: "登录后台",
    submitting: "登录中...",
    failed: "登录失败，请检查账号密码或权限状态。",
  },
  en: {
    title: "Backoffice Login",
    subtitle: "Sign in with your dedicated admin account.",
    submit: "Sign in",
    submitting: "Signing in...",
    failed: "Sign in failed. Please verify your credentials and permissions.",
  },
  fr: {
    title: "Connexion Backoffice",
    subtitle: "Connectez-vous avec votre compte admin dédié.",
    submit: "Se connecter",
    submitting: "Connexion...",
    failed: "Échec de la connexion. Vérifiez vos identifiants et permissions.",
  },
  es: {
    title: "Inicio de sesión Backoffice",
    subtitle: "Inicia sesión con tu cuenta administrativa dedicada.",
    submit: "Iniciar sesión",
    submitting: "Iniciando...",
    failed: "Error al iniciar sesión. Verifica credenciales y permisos.",
  },
} as const;

export function BackofficeLoginForm({ locale }: BackofficeLoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAdminAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const copy = useMemo(() => COPY[locale] ?? COPY.en, [locale]);

  const onFinish = async (values: LoginFormValues) => {
    setSubmitting(true);
    setError(null);

    try {
      await login(values);
      const returnUrl = searchParams.get("returnUrl");
      router.replace(returnUrl || localizePath(locale, "/backoffice"));
    } catch {
      setError(copy.failed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md items-center px-6 py-12">
      <Card className="w-full" variant="outlined">
        <div className="mb-6">
          <Typography.Title level={3} style={{ marginBottom: 8 }}>
            {copy.title}
          </Typography.Title>
          <Typography.Text type="secondary">{copy.subtitle}</Typography.Text>
        </div>

        <Form<LoginFormValues> layout="vertical" onFinish={onFinish} requiredMark={false}>
          <Form.Item label="Email" name="email" rules={[{ required: true, type: "email" }]}>
            <Input prefix={<MailOutlined />} autoComplete="email" data-testid="backoffice-login-email" />
          </Form.Item>

          <Form.Item label="Password" name="password" rules={[{ required: true, min: 8 }]}>
            <Input.Password
              prefix={<LockOutlined />}
              autoComplete="current-password"
              data-testid="backoffice-login-password"
            />
          </Form.Item>

          {error ? <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} /> : null}

          <Button
            type="primary"
            htmlType="submit"
            block
            loading={submitting}
            data-testid="backoffice-login-submit"
          >
            {submitting ? copy.submitting : copy.submit}
          </Button>
        </Form>
      </Card>
    </div>
  );
}
