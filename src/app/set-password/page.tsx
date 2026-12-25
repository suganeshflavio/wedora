'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Alert, Button, Form, Input } from 'antd';
import { CheckCircle2, Circle, LockKeyhole, Mail } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { setPasswordFormSchema, type SetPasswordFormInput } from '@wedora/validation';
import { AuthPageLayout } from '@/components/auth/auth-page-layout';
import { LoadingState } from '@/components/ui/state-feedback';
import { resolvePostSignInPath } from '@/lib/post-sign-in';
import { ApiClientError } from '@/services/api-client';
import { fetchPasswordTokenInfo, setPasswordWithToken } from '@/services/auth.service';
import { PageLoader } from '@/components/ui/wedding-loader';

function Requirement({ met, label }: { met: boolean; label: string }) {
  const Icon = met ? CheckCircle2 : Circle;
  return (
    <li className={`flex items-center gap-2 text-xs ${met ? 'text-[#2F7A5B] dark:text-[#5DB48C]' : 'text-ink-muted'}`}>
      <Icon className="h-3.5 w-3.5" />
      {label}
    </li>
  );
}

function SetPasswordContent() {
  const router = useRouter();
  const token = useSearchParams().get('token') ?? '';

  const tokenQuery = useQuery({
    queryKey: ['password-token', token],
    queryFn: () => fetchPasswordTokenInfo(token),
    enabled: token.length > 0,
    retry: false,
    staleTime: Infinity,
  });

  const setPassword = useMutation({
    mutationFn: (password: string) => setPasswordWithToken(token, password),
    onSuccess: async (result) => {
      router.replace(await resolvePostSignInPath(result.user));
    },
  });

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SetPasswordFormInput>({
    resolver: zodResolver(setPasswordFormSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });
  const password = useWatch({ control, name: 'password' }) ?? '';

  if (!token || tokenQuery.isError) {
    const message =
      tokenQuery.error instanceof ApiClientError
        ? tokenQuery.error.message
        : 'This link is invalid or has expired. Ask for a new one.';
    return (
      <AuthPageLayout title="Link expired" subtitle="Set-password links work once and expire for your security.">
        <div className="mb-5">
          <Alert type="warning" showIcon message={message} />
        </div>
        <div className="flex flex-col gap-3">
          <Link href="/forgot-password">
            <Button type="primary" size="large" block>
              Email me a new link
            </Button>
          </Link>
          <Link href="/login">
            <Button size="large" block>
              Back to sign in
            </Button>
          </Link>
        </div>
      </AuthPageLayout>
    );
  }

  if (tokenQuery.isPending) {
    return (
      <AuthPageLayout title="Checking your link">
        <LoadingState label="Verifying your secure link..." />
      </AuthPageLayout>
    );
  }

  const info = tokenQuery.data;
  const isInvite = info.purpose === 'invite';

  return (
    <AuthPageLayout
      title={isInvite ? 'Set up your account' : 'Choose a new password'}
      subtitle={
        isInvite
          ? `Welcome${info.fullName ? `, ${info.fullName}` : ''}! Choose a password to finish joining Wedora.`
          : 'Choose a new password for your Wedora account.'
      }
      footer={
        <>
          Remembered it? <Link href="/login" className="font-medium text-primary hover:text-primary-hover">Sign in</Link>
        </>
      }
    >
      {setPassword.isError && (
        <Alert
          type="error"
          showIcon
          className="mb-4"
          message={setPassword.error instanceof ApiClientError ? setPassword.error.message : 'Unable to set your password'}
        />
      )}

      <Form layout="vertical" onFinish={() => void handleSubmit((values) => setPassword.mutate(values.password))()}>
        <Form.Item label="Email">
          <Input size="large" value={info.email ?? ''} disabled prefix={<Mail className="h-4 w-4 text-ink-muted mr-1" />} />
        </Form.Item>

        <Form.Item
          label={isInvite ? 'Password' : 'New password'}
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
                autoFocus
                prefix={<LockKeyhole className="h-4 w-4 text-ink-muted mr-1" />}
                placeholder="At least 8 characters"
                autoComplete="new-password"
              />
            )}
          />
        </Form.Item>

        <ul className="-mt-2 mb-5 space-y-1.5">
          <Requirement met={password.length >= 8} label="At least 8 characters" />
          <Requirement met={/[A-Za-z]/.test(password)} label="Contains a letter" />
          <Requirement met={/\d/.test(password)} label="Contains a number" />
        </ul>

        <Form.Item
          label="Confirm password"
          validateStatus={errors.confirmPassword ? 'error' : undefined}
          help={errors.confirmPassword?.message}
          required
        >
          <Controller
            name="confirmPassword"
            control={control}
            render={({ field }) => (
              <Input.Password
                {...field}
                size="large"
                prefix={<LockKeyhole className="h-4 w-4 text-ink-muted mr-1" />}
                placeholder="Re-enter your password"
                autoComplete="new-password"
              />
            )}
          />
        </Form.Item>

        <Button type="primary" htmlType="submit" size="large" block loading={setPassword.isPending} className="mt-2">
          {isInvite ? 'Create password & continue' : 'Update password & sign in'}
        </Button>
      </Form>
    </AuthPageLayout>
  );
}

export default function SetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas"><PageLoader /></div>}>
      <SetPasswordContent />
    </Suspense>
  );
}
