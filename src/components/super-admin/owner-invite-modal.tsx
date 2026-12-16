'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { App, Form, Input, Modal } from 'antd';
import { Controller, useForm } from 'react-hook-form';
import {
  inviteOrganisationOwnerSchema,
  type InviteOrganisationOwnerInput,
} from '@wedora/validation';
import { useInviteOwner } from '@/hooks/use-super-admin';
import { ApiClientError } from '@/services/api-client';

interface OwnerInviteModalProps {
  open: boolean;
  organisationId: string | null;
  organisationName: string;
  onClose: () => void;
}

export function OwnerInviteModal({
  open,
  organisationId,
  organisationName,
  onClose,
}: OwnerInviteModalProps) {
  const { message } = App.useApp();
  const inviteMutation = useInviteOwner();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteOrganisationOwnerInput>({
    resolver: zodResolver(inviteOrganisationOwnerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      mobileCountryCode: '+91',
      mobileNumber: undefined,
    },
  });

  const handleClose = () => {
    reset();
    onClose();
  };

  const onSubmit = async (values: InviteOrganisationOwnerInput) => {
    if (!organisationId) return;
    try {
      await inviteMutation.mutateAsync({
        orgId: organisationId,
        input: {
          ...values,
          mobileNumber: values.mobileNumber?.trim() ? values.mobileNumber.trim() : undefined,
        },
      });
      message.success(`Owner invitation sent for ${organisationName}`);
      handleClose();
    } catch (err) {
      const errMsg = err instanceof ApiClientError ? err.message : 'Failed to send invitation';
      message.error(errMsg);
    }
  };

  return (
    <Modal
      open={open}
      title={`Invite Organisation Owner — ${organisationName}`}
      onCancel={handleClose}
      onOk={() => void handleSubmit(onSubmit)()}
      okText="Send Owner Invitation"
      confirmLoading={inviteMutation.isPending}
      destroyOnClose
    >
      <Form layout="vertical" className="mt-4">
        <Form.Item
          label="Full Name"
          validateStatus={errors.fullName ? 'error' : undefined}
          help={errors.fullName?.message}
          required
        >
          <Controller
            name="fullName"
            control={control}
            render={({ field }) => <Input {...field} placeholder="e.g. Aarav Kapoor" />}
          />
        </Form.Item>

        <Form.Item
          label="Email Address"
          validateStatus={errors.email ? 'error' : undefined}
          help={errors.email?.message}
          required
        >
          <Controller
            name="email"
            control={control}
            render={({ field }) => <Input {...field} placeholder="owner@agency.in" />}
          />
        </Form.Item>

        <Form.Item
          label="Indian Mobile Number (Optional)"
          validateStatus={errors.mobileNumber ? 'error' : undefined}
          help={errors.mobileNumber?.message}
        >
          <Controller
            name="mobileNumber"
            control={control}
            render={({ field }) => (
              <Input
                {...field}
                value={field.value ?? ''}
                addonBefore="+91"
                placeholder="9876543210"
                maxLength={10}
              />
            )}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
