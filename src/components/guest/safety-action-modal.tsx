'use client';

import { App, Button, Input, Modal, Select, Typography } from 'antd';
import { useState } from 'react';
import type { ReportReason, ReportTargetType } from '@wedora/shared-types';
import { useBlockGuest, useReportTarget } from '@/hooks/use-connect';
import { ApiClientError } from '@/services/api-client';

interface SafetyActionModalProps {
  open: boolean;
  mode: 'BLOCK' | 'REPORT';
  eventId: string;
  targetName: string;
  targetEventGuestId: string;
  targetType?: Extract<ReportTargetType, 'GUEST_PROFILE' | 'CHAT_MESSAGE'>;
  targetId?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export function SafetyActionModal({
  open,
  mode,
  eventId,
  targetName,
  targetEventGuestId,
  targetType = 'GUEST_PROFILE',
  targetId,
  onClose,
  onSuccess,
}: SafetyActionModalProps) {
  const { message } = App.useApp();
  const [reason, setReason] = useState<ReportReason>('HARASSMENT');
  const [details, setDetails] = useState('');

  const blockMutation = useBlockGuest(eventId);
  const reportMutation = useReportTarget(eventId);

  const handleClose = () => {
    setDetails('');
    onClose();
  };

  const handleSubmit = async () => {
    try {
      if (mode === 'BLOCK') {
        await blockMutation.mutateAsync({
          targetEventGuestId,
          reason: details.trim() || undefined,
        });
        message.success(`${targetName} has been blocked for this wedding`);
      } else {
        await reportMutation.mutateAsync({
          targetType,
          targetId: targetId ?? targetEventGuestId,
          reason,
          details: details.trim() || undefined,
        });
        message.success('Report submitted to Wedora Trust & Safety');
      }
      onSuccess?.();
      handleClose();
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Safety action failed');
    }
  };

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      title={mode === 'BLOCK' ? `Block ${targetName}` : `Report ${targetName}`}
      footer={[
        <Button key="cancel" onClick={handleClose}>
          Cancel
        </Button>,
        <Button
          key="confirm"
          type="primary"
          danger
          loading={blockMutation.isPending || reportMutation.isPending}
          onClick={() => void handleSubmit()}
        >
          {mode === 'BLOCK' ? 'Block Guest' : 'Submit Report'}
        </Button>,
      ]}
      destroyOnClose
    >
      <div className="space-y-4 mt-3">
        <Typography.Paragraph className="text-xs text-ink-secondary !mb-0">
          {mode === 'BLOCK'
            ? 'Blocking immediately removes this guest from discovery, matches, and chat for this event.'
            : 'Reports are confidentially reviewed by Wedora platform moderators.'}
        </Typography.Paragraph>

        {mode === 'REPORT' && (
          <Select<ReportReason>
            className="w-full"
            value={reason}
            onChange={setReason}
            options={[
              { label: 'Harassment or unwelcome behavior', value: 'HARASSMENT' },
              { label: 'Fake or impersonated profile', value: 'FAKE_PROFILE' },
              { label: 'Suspected underage participant (<18)', value: 'UNDERAGE_SUSPECTED' },
              { label: 'Spam or solicitation', value: 'SPAM' },
              { label: 'Inappropriate content', value: 'INAPPROPRIATE_CONTENT' },
              { label: 'Other concern', value: 'OTHER' },
            ]}
          />
        )}

        <Input.TextArea
          rows={3}
          placeholder={
            mode === 'BLOCK'
              ? 'Optional private note for blocking...'
              : 'Share helpful context for moderators...'
          }
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />
      </div>
    </Modal>
  );
}
