'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Form, Input } from 'antd';
import { LockKeyhole, Mail } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { passwordLoginSchema, type PasswordLoginInput } from '@wedora/validation';
import Link from 'next/link';
import { AuthPageLayout } from '@/components/auth/auth-page-layout';
import { LoadingState } from '@/components/ui/state-feedback';
import { useCurrentPrincipal, usePasswordLogin } from '@/hooks/use-auth';
import { ApiClientError, getStoredAccessToken } from '@/services/api-client';
import { resolvePostSignInPath } from '@/lib/post-sign-in';
import { PageLoader } from '@/components/ui/wedding-loader';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const loginMutation = usePasswordLogin();

  // Already signed in? Skip the form and go straight to the requested page / role home.
  const [hasStoredToken, setHasStoredToken] = useState(false);
  useEffect(() => setHasStoredToken(Boolean(getStoredAccessToken())), []);
  const { data: principal } = useCurrentPrincipal(hasStoredToken);
  const [redirecting, setRedirecting] = useState(false);
  useEffect(() => {
    if (!principal || loginMutation.isPending || loginMutation.isSuccess) return;
    setRedirecting(true);
    void resolvePostSignInPath(principal, searchParams.get('next')).then((path) => router.replace(path));
  }, [principal, loginMutation.isPending, loginMutation.isSuccess, router, searchParams]);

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
    router.replace(await resolvePostSignInPath(result.user, searchParams.get('next')));
  };

  if (redirecting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="w-full max-w-md">
          <LoadingState label="Already signed in, redirecting..." />
        </div>
      </div>
    );
  }

  return (
    <AuthPageLayout
      title="Platform Console Sign In"
      subtitle="Sign in with your Super Admin or staff credentials"
      footer={
        <>
          New here? Use the <strong>Set up your account</strong> link in your invitation email.
        </>
      }
    >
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

            <div className="-mt-3 mb-4 text-right">
              <Link href="/forgot-password" className="text-sm font-medium text-primary hover:text-primary-hover">
                Forgot password?
              </Link>
            </div>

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

          <p className="mt-5 text-center text-sm text-ink-secondary">
            Couple, family or guest?{' '}
            <Link
              href={`/signin${searchParams.get('next') ? `?next=${encodeURIComponent(searchParams.get('next') as string)}` : ''}`}
              className="font-medium text-primary hover:underline"
            >
              Sign in with email or Google
            </Link>
          </p>
    </AuthPageLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas"><PageLoader /></div>}>
      <LoginFormContent />
    </Suspense>
  );
}
