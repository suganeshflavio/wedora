'use client';

import { App, Input, Modal, Segmented, Select, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import Link from 'next/link';
import { useState } from 'react';
import type { ProCategory, ProEnquiryItem, ProEnquiryStatus } from '@wedora/shared-types';
import { ErrorState } from '@/components/ui/state-feedback';
import { useAdminProEnquiries, useUpdateAdminProEnquiry } from '@/hooks/use-pros';
import { formatDate, formatDateTime } from '@/lib/format';
import { PRO_CATEGORIES, SERVICE_LABELS } from '@/lib/pros';
import { formatRupees, telHref, whatsappHref } from '@/lib/venues';

const STATUS_OPTIONS: { value: ProEnquiryStatus; label: string; color: string }[] = [
  { value: 'SENT', label: 'New', color: 'gold' },
  { value: 'REPLIED', label: 'Replied', color: 'blue' },
  { value: 'BOOKED', label: 'Booked', color: 'green' },
  { value: 'CLOSED', label: 'Closed', color: 'default' },
];
const COLOR = Object.fromEntries(STATUS_OPTIONS.map((o) => [o.value, o.color])) as Record<ProEnquiryStatus, string>;

export default function AdminProEnquiriesPage() {
  const { message } = App.useApp();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<ProEnquiryStatus | undefined>();
  const [category, setCategory] = useState<ProCategory | 'ALL'>('ALL');
  const { data, isLoading, isError, refetch } = useAdminProEnquiries({ page, limit: 20, status, category: category === 'ALL' ? undefined : category });
  const update = useUpdateAdminProEnquiry();
  const [editing, setEditing] = useState<ProEnquiryItem | null>(null);
  const [nextStatus, setNextStatus] = useState<ProEnquiryStatus>('REPLIED');
  const [reply, setReply] = useState('');

  const open = (e: ProEnquiryItem) => {
    setEditing(e);
    setNextStatus(e.status === 'SENT' ? 'REPLIED' : e.status);
    setReply(e.adminReply ?? '');
  };

  const columns: ColumnsType<ProEnquiryItem> = [
    { title: 'Received', key: 'created', render: (_, e) => <span className="text-xs">{formatDateTime(e.createdAt)}</span> },
    {
      title: 'Pro',
      key: 'pro',
      render: (_, e) => (
        <Link href={`${PRO_CATEGORIES[e.pro.category].path}/${e.pro.slug}`} target="_blank" className="font-medium">
          {e.pro.name}
          <span className="block text-xs text-ink-muted">
            {e.pro.categoryLabel} · {e.pro.city}
          </span>
        </Link>
      ),
    },
    {
      title: 'Customer',
      key: 'customer',
      render: (_, e) => (
        <div className="text-xs">
          <p className="text-sm font-medium text-ink">{e.contactName}</p>
          <a href={telHref(e.contactPhone)}>{e.contactPhone}</a>
          {' · '}
          <a href={whatsappHref(e.contactPhone)} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
          {e.contactEmail ? <p className="text-ink-muted">{e.contactEmail}</p> : null}
        </div>
      ),
    },
    {
      title: 'Details',
      key: 'details',
      render: (_, e) => (
        <div className="max-w-xs text-xs text-ink-secondary">
          {e.eventDate ? <p>Wedding: {formatDate(e.eventDate)}{e.eventCity ? `, ${e.eventCity}` : ''}</p> : null}
          {e.services.length ? <p>Needs: {e.services.map((s) => SERVICE_LABELS[s] ?? s).join(', ')}</p> : null}
          {e.packageName ? <p>Package: {e.packageName}</p> : null}
          {e.peopleCount ? <p>People: {e.peopleCount}</p> : null}
          {e.budgetRupees ? <p>Budget: {formatRupees(e.budgetRupees)}</p> : null}
          {e.message ? <p className="line-clamp-3 italic">“{e.message}”</p> : null}
        </div>
      ),
    },
    { title: 'Status', key: 'status', render: (_, e) => <Tag color={COLOR[e.status]}>{e.statusLabel}</Tag> },
    {
      title: '',
      key: 'action',
      render: (_, e) => (
        <button type="button" onClick={() => open(e)} className="cursor-pointer text-sm font-medium text-primary">
          Update
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <Typography.Title level={3} className="!mb-1 !font-serif">
          Wedding pro enquiries
        </Typography.Title>
        <Typography.Text type="secondary">
          Follow up with customers. They get an email each time you change the status or reply. Marking an enquiry Booked lets the customer review the pro after the wedding.
        </Typography.Text>
      </div>
      <div className="flex flex-wrap gap-2">
        <Segmented
          value={category}
          onChange={(v) => {
            setCategory(v as ProCategory | 'ALL');
            setPage(1);
          }}
          options={[
            { value: 'ALL', label: 'All' },
            { value: 'PHOTOGRAPHY', label: 'Photography' },
            { value: 'MAKEUP', label: 'Makeup' },
            { value: 'CATERING', label: 'Catering' },
            { value: 'MUSIC', label: 'Music' },
          ]}
        />
        <Select
          allowClear
          placeholder="All statuses"
          value={status}
          onChange={(v) => { setStatus(v); setPage(1); }}
          className="w-52"
          options={STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))}
        />
      </div>
      {isError ? (
        <ErrorState message="Could not load enquiries" onRetry={() => void refetch()} />
      ) : (
        <Table<ProEnquiryItem>
          rowKey="id"
          loading={isLoading}
          columns={columns}
          dataSource={data?.items ?? []}
          scroll={{ x: 900 }}
          pagination={{ current: page, pageSize: 20, total: data?.meta.totalItems ?? 0, onChange: setPage, showSizeChanger: false }}
          locale={{ emptyText: 'No enquiries yet' }}
        />
      )}
      <Modal
        open={Boolean(editing)}
        title={editing ? `${editing.contactName} · ${editing.pro.name}` : ''}
        okText="Save & notify customer"
        confirmLoading={update.isPending}
        onCancel={() => setEditing(null)}
        onOk={() => {
          if (!editing) return;
          update.mutate(
            { id: editing.id, status: nextStatus, adminReply: reply.trim() || null },
            {
              onSuccess: () => {
                void message.success('Enquiry updated');
                setEditing(null);
              },
              onError: (e) => void message.error(e instanceof Error ? e.message : 'Could not update'),
            },
          );
        }}
      >
        <div className="space-y-3">
          <Select className="w-full" value={nextStatus} onChange={setNextStatus} options={STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))} />
          <Input.TextArea rows={4} maxLength={2000} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Message to the customer (e.g. they are free on your date; quote sent on WhatsApp)" />
        </div>
      </Modal>
    </div>
  );
}
