'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Alert, Button, Form, Input, Result } from 'antd';
import { Mail, MailCheck } from 'lucide-react';
import Link from 'next/link';
import { Controller, useForm } from 'react-hook-form';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@wedora/validation';
import { AuthPageLayout } from '@/components/auth/auth-page-layout';
import { ApiClientError } from '@/services/api-client';
import { requestPasswordReset } from '@/services/auth.service';

export default function ForgotPasswordPage() {
  const reset = useMutation({ mutationFn: (input: ForgotPasswordInput) => requestPasswordReset(input.email) });
  const {
    control,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const backToSignIn = (
    <Link href="/login" className="font-medium text-primary hover:text-primary-hover">
      Back to sign in
    </Link>
  );

  if (reset.isSuccess) {
    return (
      <AuthPageLayout title="Check your inbox" footer={backToSignIn}>
        <Result
          icon={<MailCheck className="mx-auto h-12 w-12 text-gold" />}
          status="success"
          subTitle={
            <>
              If an account exists for <strong>{getValues('email')}</strong>, we&apos;ve sent a link to reset your
              password. It expires in 1 hour. Check your spam folder if it doesn&apos;t arrive in a few minutes.
            </>
          }
          className="!p-0"
        />
      </AuthPageLayout>
    );
  }

  return (
    <AuthPageLayout
      title="Forgot your password?"
      subtitle="Enter your work email and we'll send you a link to set a new one."
      footer={backToSignIn}
    >
      {reset.isError && (
        <Alert
          type="error"
          showIcon
          className="mb-4"
          message={reset.error instanceof ApiClientError ? reset.error.message : 'Unable to send the reset link'}
        />
      )}
      <Form layout="vertical" onFinish={() => void handleSubmit((values) => reset.mutate(values))()}>
        <Form.Item label="Work Email" validateStatus={errors.email ? 'error' : undefined} help={errors.email?.message} required>
          <Controller
            name="email"
            control={control}
            render={({ field }) => (
              <Input
                {...field}
                size="large"
                autoFocus
                prefix={<Mail className="h-4 w-4 text-ink-muted mr-1" />}
                placeholder="you@company.com"
                autoComplete="email"
              />
            )}
          />
        </Form.Item>
        <Button type="primary" htmlType="submit" size="large" block loading={reset.isPending} className="mt-2">
          Email me a reset link
        </Button>
      </Form>
    </AuthPageLayout>
  );
}
