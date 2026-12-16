import React, { useEffect, useState, useCallback } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import notificationService from '../services/notificationService';
import { formatDateTime } from '../utils/formatters';

const Notifications = () => {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await notificationService.getNotifications({ page, limit: 10 });
      setItems(res.data?.items || []);
      setUnreadCount(res.data?.unreadCount || 0);
      setPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id);
      fetchNotifications();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not mark notification read');
    }
  };

  const handleMarkAll = async () => {
    try {
      await notificationService.markAllRead();
      fetchNotifications();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not mark all read');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-3xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">Notifications</h1>
            <p className="text-sm text-slate-400 mt-1">
              {unreadCount > 0 ? `${unreadCount} unread notification(s)` : 'You are all caught up.'}
            </p>
          </div>
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleMarkAll} className="flex items-center gap-1.5 self-start">
              <CheckCheck size={15} /> Mark All Read
            </Button>
          )}
        </div>

        <Card>
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-12"><Loader /></div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No notifications"
              description="Updates about rides, bus reservations, and payments will appear here."
            />
          ) : (
            <div className="space-y-3">
              {items.map((n) => (
                <div
                  key={n._id}
                  className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    n.isRead
                      ? 'bg-slate-900/40 border-slate-800/80'
                      : 'bg-indigo-950/30 border-indigo-500/30'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={n.type === 'safety' ? 'danger' : 'primary'}>{n.type}</Badge>
                      <h4 className="text-sm font-bold text-slate-100">{n.title}</h4>
                      {!n.isRead && <span className="w-2 h-2 rounded-full bg-indigo-400" />}
                    </div>
                    <p className="text-sm text-slate-300">{n.message}</p>
                    <p className="text-xs text-slate-500">{formatDateTime(n.createdAt)}</p>
                  </div>
                  {!n.isRead && (
                    <Button size="sm" variant="outline" onClick={() => handleMarkRead(n._id)}>
                      Mark Read
                    </Button>
                  )}
                </div>
              ))}
              <Pagination currentPage={page} totalPages={pages} onPageChange={setPage} className="mt-4" />
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Notifications;
