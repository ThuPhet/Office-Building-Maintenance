import { Link } from 'react-router-dom';

import { getRoleLabel } from '@/shared/constants/roles';
import { formatDateTime } from '@/shared/lib/date';
import { EmptyState } from '@/shared/ui';

import type { RegistrationRequestListItem } from '../types/registration.types';
import { ApproveAction } from './approve-action';
import { RegistrationStatusBadge } from './registration-status-badge';
import { RejectModal } from './reject-modal';

interface RegistrationRequestListProps {
  items: RegistrationRequestListItem[];
}

export function RegistrationRequestList({
  items
}: RegistrationRequestListProps) {
  if (items.length === 0) {
    return (
      <EmptyState
        description="There are no account requests for the current filter."
        title="No registration requests"
      />
    );
  }

  return (
    <div className="data-table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Full name</th>
            <th>Username</th>
            <th>Email</th>
            <th>Requested role</th>
            <th>Status</th>
            <th>Created</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.fullName}</td>
              <td>{item.username}</td>
              <td>{item.email}</td>
              <td>{getRoleLabel(item.requestedRole)}</td>
              <td>
                <RegistrationStatusBadge status={item.status} />
              </td>
              <td>{formatDateTime(item.createdAt)}</td>
              <td>
                <div className="row-actions">
                  <Link
                    className="text-link"
                    to={`/manager/registration-requests/${item.id}`}
                  >
                    View
                  </Link>
                  {item.status === 'PendingApproval' ? (
                    <>
                      <ApproveAction id={item.id} username={item.username} />
                      <RejectModal id={item.id} username={item.username} />
                    </>
                  ) : null}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
