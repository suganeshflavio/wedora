'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Card, Form, Input, Typography } from 'antd';
import { LockKeyhole, Mail } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { passwordLoginSchema, type PasswordLoginInput } from '@wedora/validation';
import { BrandLogo } from '@/components/brand/brand-logo';
import { ThemeToggle } from '@/components/brand/theme-toggle';
import { usePasswordLogin } from '@/hooks/use-auth';
import { ApiClientError } from '@/services/api-client';
import { fetchCurrentPrincipal } from '@/services/auth.service';
import { fetchMyOrganisations } from '@/services/organisation.service';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const loginMutation = usePasswordLogin();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PasswordLoginInput>({
    resolver: zodResolver(passwordLoginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: PasswordLoginInput) => {
    const result = await loginMutation.mutateAsync(values);
    const nextPath = searchParams.get('next');
    if (nextPath && nextPath.startsWith('/')) {
      router.replace(nextPath);
      return;
    }
    if (result.user.globalRole === 'SUPER_ADMIN') {
      router.replace('/super-admin/dashboard');
      return;
    }
    try {
      const memberships = await fetchMyOrganisations();
      if (memberships.length > 0) {
        router.replace('/organisation/dashboard');
        return;
      }
      const principal = await fetchCurrentPrincipal();
      const coupleEvent = principal.events.find((e) => e.role === 'COUPLE');
      if (coupleEvent) {
        router.replace(`/couple/events/${coupleEvent.eventId}`);
        return;
      }
    } catch {
      // Fallback safely to home if caller has no organisation memberships
    }
    router.replace('/');
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="flex items-center justify-between px-6 py-4 border-b border-border-subtle bg-surface/80 backdrop-blur-md">
        <BrandLogo size="sm" showWordmark href="/" />
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center p-4 sm:p-6">
        <Card className="w-full max-w-md border-border-gold/50 bg-surface shadow-[var(--shadow-gold)]">
          <div className="mb-6 text-center space-y-2">
            <Typography.Title level={2} className="!mb-0 !font-serif !text-3xl">
              Platform Console Sign In
            </Typography.Title>
            <Typography.Text className="text-ink-secondary text-sm">
              Sign in with your Super Admin or staff credentials
            </Typography.Text>
          </div>

          {loginMutation.isError && (
            <Alert
              type="error"
              showIcon
              className="mb-4"
              message={
                loginMutation.error instanceof ApiClientError
                  ? loginMutation.error.message
                  : 'Unable to authenticate'
              }
            />
          )}

          <Form layout="vertical" onFinish={() => void handleSubmit(onSubmit)()}>
            <Form.Item
              label="Work Email"
              validateStatus={errors.email ? 'error' : undefined}
              help={errors.email?.message}
              required
            >
              <Controller
                name="email"
                control={control}
                render={({ field }) => (
                  <Input
                    {...field}
                    size="large"
                    prefix={<Mail className="h-4 w-4 text-ink-muted mr-1" />}
                    placeholder="superadmin@wedora.in"
                    autoComplete="email"
                  />
                )}
              />
            </Form.Item>

            <Form.Item
              label="Password"
              validateStatus={errors.password ? 'error' : undefined}
              help={errors.password?.message}
              required
            >
              <Controller
                name="password"
                control={control}
                render={({ field }) => (
                  <Input.Password
                    {...field}
                    size="large"
                    prefix={<LockKeyhole className="h-4 w-4 text-ink-muted mr-1" />}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                  />
                )}
              />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={loginMutation.isPending}
              className="mt-2"
            >
              Sign In to Wedora
            </Button>
          </Form>
        </Card>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <LoginFormContent />
    </Suspense>
  );
}
