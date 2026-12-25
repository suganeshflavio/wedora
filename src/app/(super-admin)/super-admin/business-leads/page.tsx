'use client';

import { App, Input, Modal, Select, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useState } from 'react';
import { ErrorState } from '@/components/ui/state-feedback';
import { useAdminBusinessLeads, useUpdateBusinessLead } from '@/hooks/use-business';
import { formatDateTime } from '@/lib/format';
import { telHref, whatsappHref } from '@/lib/venues';
import { BUSINESS_TYPE_LABELS, type BusinessLead, type BusinessLeadStatus, type BusinessType } from '@/services/business.service';

const STATUS_OPTIONS: { value: BusinessLeadStatus; label: string; color: string }[] = [
  { value: 'NEW', label: 'New', color: 'gold' },
  { value: 'CONTACTED', label: 'Contacted', color: 'blue' },
  { value: 'ONBOARDED', label: 'Onboarded', color: 'green' },
  { value: 'CLOSED', label: 'Closed', color: 'default' },
];
const COLOR = Object.fromEntries(STATUS_OPTIONS.map((o) => [o.value, o.color])) as Record<BusinessLeadStatus, string>;

export default function AdminBusinessLeadsPage() {
  const { message } = App.useApp();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<BusinessLeadStatus | undefined>();
  const [businessType, setBusinessType] = useState<BusinessType | undefined>();
  const [q, setQ] = useState('');
  const { data, isLoading, isError, refetch } = useAdminBusinessLeads({ page, limit: 20, status, businessType, q: q || undefined });
  const update = useUpdateBusinessLead();
  const [editing, setEditing] = useState<BusinessLead | null>(null);
  const [nextStatus, setNextStatus] = useState<BusinessLeadStatus>('CONTACTED');
  const [note, setNote] = useState('');
  const newCount = (data?.meta as { newCount?: number } | undefined)?.newCount ?? 0;

  const open = (lead: BusinessLead) => {
    setEditing(lead);
    setNextStatus(lead.status === 'NEW' ? 'CONTACTED' : lead.status);
    setNote(lead.adminNote ?? '');
  };

  const columns: ColumnsType<BusinessLead> = [
    { title: 'Received', key: 'created', render: (_, l) => <span className="text-xs">{formatDateTime(l.createdAt)}</span> },
    {
      title: 'Business',
      key: 'business',
      render: (_, l) => (
        <div>
          <p className="font-medium text-ink">{l.businessName}</p>
          <p className="text-xs text-ink-muted">
            {l.businessTypeLabel} · {l.city}
          </p>
          {l.website ? (
            <a href={/^https?:\/\//.test(l.website) ? l.website : `https://${l.website}`} target="_blank" rel="noopener noreferrer nofollow" className="text-xs">
              {l.website}
            </a>
          ) : null}
        </div>
      ),
    },
    {
      title: 'Contact',
      key: 'contact',
      render: (_, l) => (
        <div className="text-xs">
          <p className="text-sm font-medium text-ink">{l.contactName}</p>
          <a href={telHref(l.phone)}>{l.phone}</a>
          {' · '}
          <a href={whatsappHref(l.phone)} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
          <p>
            <a href={`mailto:${l.email}`}>{l.email}</a>
          </p>
        </div>
      ),
    },
    {
      title: 'Message & notes',
      key: 'message',
      render: (_, l) => (
        <div className="max-w-xs text-xs text-ink-secondary">
          {l.message ? <p className="line-clamp-3 italic">“{l.message}”</p> : <p className="text-ink-muted">No message</p>}
          {l.adminNote ? <p className="mt-1 rounded bg-subtle px-2 py-1 not-italic">Note: {l.adminNote}</p> : null}
        </div>
      ),
    },
    { title: 'Status', key: 'status', render: (_, l) => <Tag color={COLOR[l.status]}>{l.statusLabel}</Tag> },
    {
      title: '',
      key: 'action',
      render: (_, l) => (
        <button type="button" onClick={() => open(l)} className="cursor-pointer text-sm font-medium text-primary">
          Update
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <Typography.Title level={3} className="!mb-1 !font-serif">
          Business enquiries {newCount ? <Tag color="gold" className="!ml-2 align-middle">{newCount} new</Tag> : null}
        </Typography.Title>
        <Typography.Text type="secondary">
          Planners, venues and vendors who asked to join Wedora from the “List your business” page. Super Admins also get an email for each one.
        </Typography.Text>
      </div>
      <div className="flex flex-wrap gap-2">
        <Select
          allowClear
          placeholder="All statuses"
          value={status}
          onChange={(v) => { setStatus(v); setPage(1); }}
          className="w-44"
          options={STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))}
        />
        <Select
          allowClear
          placeholder="All business types"
          value={businessType}
          onChange={(v) => { setBusinessType(v); setPage(1); }}
          className="w-64"
          options={(Object.keys(BUSINESS_TYPE_LABELS) as BusinessType[]).map((value) => ({ value, label: BUSINESS_TYPE_LABELS[value] }))}
        />
        <Input.Search allowClear placeholder="Search name, city, phone or email" onSearch={(v) => { setQ(v.trim()); setPage(1); }} className="max-w-sm" />
      </div>
      {isError ? (
        <ErrorState message="Could not load business enquiries" onRetry={() => void refetch()} />
      ) : (
        <Table<BusinessLead>
          rowKey="id"
          loading={isLoading}
          columns={columns}
          dataSource={data?.items ?? []}
          scroll={{ x: 900 }}
          pagination={{ current: page, pageSize: 20, total: data?.meta.totalItems ?? 0, onChange: setPage, showSizeChanger: false }}
          locale={{ emptyText: 'No business enquiries yet' }}
        />
      )}
      <Modal
        open={Boolean(editing)}
        title={editing ? `${editing.businessName} · ${editing.contactName}` : ''}
        okText="Save"
        confirmLoading={update.isPending}
        onCancel={() => setEditing(null)}
        onOk={() => {
          if (!editing) return;
          update.mutate(
            { id: editing.id, status: nextStatus, adminNote: note.trim() || null },
            {
              onSuccess: () => {
                void message.success('Business enquiry updated');
                setEditing(null);
              },
              onError: (e) => void message.error(e instanceof Error ? e.message : 'Could not update'),
            },
          );
        }}
      >
        <div className="space-y-3">
          <Select className="w-full" value={nextStatus} onChange={setNextStatus} options={STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))} />
          <Input.TextArea rows={4} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Internal note (e.g. called on Monday, demo booked, sent pricing)" />
          <p className="text-xs text-ink-muted">Notes are only visible to Super Admins.</p>
        </div>
      </Modal>
    </div>
  );
}
