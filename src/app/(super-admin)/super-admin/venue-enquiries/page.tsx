'use client';

import { App, Input, Modal, Select, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import Link from 'next/link';
import { useState } from 'react';
import type { VenueEnquiryItem, VenueEnquiryStatus } from '@wedora/shared-types';
import { ErrorState } from '@/components/ui/state-feedback';
import { useAdminEnquiries, useUpdateAdminEnquiry } from '@/hooks/use-venues';
import { formatDate, formatDateTime } from '@/lib/format';
import { formatRupees, telHref, whatsappHref } from '@/lib/venues';

const STATUS_OPTIONS: { value: VenueEnquiryStatus; label: string; color: string }[] = [
  { value: 'SENT', label: 'New', color: 'gold' },
  { value: 'REPLIED', label: 'Replied', color: 'blue' },
  { value: 'VISIT_BOOKED', label: 'Site visit booked', color: 'green' },
  { value: 'CLOSED', label: 'Closed', color: 'default' },
];
const COLOR = Object.fromEntries(STATUS_OPTIONS.map((o) => [o.value, o.color])) as Record<VenueEnquiryStatus, string>;

export default function AdminVenueEnquiriesPage() {
  const { message } = App.useApp();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<VenueEnquiryStatus | undefined>();
  const { data, isLoading, isError, refetch } = useAdminEnquiries({ page, limit: 20, status });
  const update = useUpdateAdminEnquiry();
  const [editing, setEditing] = useState<VenueEnquiryItem | null>(null);
  const [nextStatus, setNextStatus] = useState<VenueEnquiryStatus>('REPLIED');
  const [reply, setReply] = useState('');

  const open = (e: VenueEnquiryItem) => {
    setEditing(e);
    setNextStatus(e.status === 'SENT' ? 'REPLIED' : e.status);
    setReply(e.adminReply ?? '');
  };

  const columns: ColumnsType<VenueEnquiryItem> = [
    {
      title: 'Received',
      key: 'created',
      render: (_, e) => <span className="text-xs">{formatDateTime(e.createdAt)}</span>,
    },
    {
      title: 'Venue',
      key: 'venue',
      render: (_, e) => (
        <Link href={`/venues/${e.venue.slug}`} target="_blank" className="font-medium">
          {e.venue.name}
          <span className="block text-xs text-ink-muted">{e.venue.city}</span>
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
          {e.eventDate ? <p>Wedding: {formatDate(e.eventDate)}</p> : null}
          {e.guestCount ? <p>Guests: {e.guestCount}</p> : null}
          {e.budgetRupees ? <p>Budget: {formatRupees(e.budgetRupees)}</p> : null}
          {e.wantsSiteVisit ? <p className="font-medium text-ink">Site visit {e.preferredVisitDate ? formatDate(e.preferredVisitDate) : 'requested'}</p> : null}
          {e.message ? <p className="line-clamp-3 italic">“{e.message}”</p> : null}
        </div>
      ),
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, e) => <Tag color={COLOR[e.status]}>{e.statusLabel}</Tag>,
    },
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
          Venue enquiries
        </Typography.Title>
        <Typography.Text type="secondary">Follow up with customers. They get an email each time you change the status or reply.</Typography.Text>
      </div>
      <Select
        allowClear
        placeholder="All statuses"
        value={status}
        onChange={(v) => { setStatus(v); setPage(1); }}
        className="w-52"
        options={STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))}
      />
      {isError ? (
        <ErrorState message="Could not load enquiries" onRetry={() => void refetch()} />
      ) : (
        <Table<VenueEnquiryItem>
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
        title={editing ? `${editing.contactName} · ${editing.venue.name}` : ''}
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
          <Input.TextArea rows={4} maxLength={2000} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Message to the customer (e.g. the venue is free on that date; site visit Saturday 11 am)" />
        </div>
      </Modal>
    </div>
  );
}
