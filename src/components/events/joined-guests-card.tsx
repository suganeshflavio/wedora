'use client';

import { Card, Table, Tag, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Users } from 'lucide-react';
import { useState } from 'react';
import type { EventGuestListItem, GuestSide } from '@wedora/shared-types';
import { ErrorState } from '@/components/ui/state-feedback';
import { useEventGuests } from '@/hooks/use-invitations';
import { formatDateTime } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

const SIDE_LABEL: Record<GuestSide, string> = {
  BRIDE: "Bride's side",
  GROOM: "Groom's side",
  BOTH: 'Both families',
  FRIENDS: 'Friends',
};

const PAGE_SIZE = 20;

/** Guests who joined this wedding through a QR code / invite link (event staff only). */
export function JoinedGuestsCard({ eventId }: { eventId: string }) {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error, refetch } = useEventGuests(eventId, { page, limit: PAGE_SIZE });

  const columns: ColumnsType<EventGuestListItem> = [
    {
      title: 'Guest',
      key: 'guest',
      render: (_, g) => (
        <div className="min-w-[160px]">
          <div className="font-medium text-ink">
            {g.fullName ?? 'Name not added yet'}
            {g.role === 'COUPLE' && (
              <Tag color="gold" className="ml-2">
                Couple
              </Tag>
            )}
          </div>
          <div className="text-xs text-ink-muted">{g.email ?? g.mobileE164 ?? '—'}</div>
        </div>
      ),
    },
    {
      title: 'Joined Via',
      key: 'via',
      render: (_, g) =>
        g.joinedVia === 'INVITATION' ? (
          <Tag color="volcano">{g.invitationLabel ?? 'QR / invite link'}</Tag>
        ) : (
          <Tag>Added directly</Tag>
        ),
    },
    {
      title: 'Side',
      dataIndex: 'guestSide',
      render: (side: GuestSide) => SIDE_LABEL[side] ?? side,
    },
    {
      title: 'RSVP',
      dataIndex: 'rsvpStatus',
      render: (rsvp: EventGuestListItem['rsvpStatus']) => (
        <Tag color={rsvp === 'JOINED' ? 'green' : rsvp === 'DECLINED' ? 'red' : 'default'}>{rsvp}</Tag>
      ),
    },
    {
      title: 'Wedora Connect',
      key: 'connect',
      render: (_, g) =>
        !g.matchmakingOptIn ? (
          <span className="text-xs text-ink-muted">Not opted in</span>
        ) : g.profileComplete ? (
          <Tag color="magenta">Profile live</Tag>
        ) : (
          <Tooltip title="Opted in but hasn't finished their profile, so they don't appear in Discover yet">
            <Tag>Profile incomplete</Tag>
          </Tooltip>
        ),
    },
    {
      title: 'Joined',
      dataIndex: 'joinedAt',
      render: (iso: string) => <span className="whitespace-nowrap text-xs">{formatDateTime(iso)}</span>,
    },
  ];

  return (
    <Card
      className="border-border-subtle bg-surface"
      title={
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-gold" />
          <span>Joined Guests</span>
          {data && <Tag className="ml-1">{data.meta.totalItems}</Tag>}
        </div>
      }
    >
      {isError ? (
        <ErrorState
          message={error instanceof ApiClientError ? error.message : 'Unable to load guests'}
          onRetry={() => void refetch()}
        />
      ) : (
        <Table<EventGuestListItem>
          rowKey="id"
          size="middle"
          loading={isLoading}
          columns={columns}
          dataSource={data?.items ?? []}
          scroll={{ x: 'max-content' }}
          locale={{ emptyText: 'No guests have joined yet. Share a QR invitation to get started.' }}
          pagination={{
            current: page,
            pageSize: PAGE_SIZE,
            total: data?.meta.totalItems ?? 0,
            onChange: setPage,
            hideOnSinglePage: true,
            showSizeChanger: false,
          }}
        />
      )}
    </Card>
  );
}
