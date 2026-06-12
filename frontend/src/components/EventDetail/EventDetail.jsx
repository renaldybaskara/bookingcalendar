import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { useState } from 'react';
import { deleteEvent } from '../../services/api';
import { format } from 'date-fns';

const TYPE_LABELS = { direct: 'Direct Booking', airbnb: 'Airbnb', block: 'Blocked' };
const TYPE_BADGE = { direct: 'bg-blue-100 text-blue-700', airbnb: 'bg-red-100 text-red-700', block: 'bg-gray-100 text-gray-700' };
const fmtDate = (d) => { try { return format(new Date(d), 'MMM d, yyyy'); } catch { return d; } };

export default function EventDetail({ event, onClose, onDeleted }) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!window.confirm('Delete this event?')) return;
    setLoading(true);
    try { await deleteEvent(event.id); onDeleted(); }
    catch (err) { window.alert(err.response?.data?.error || err.message); setLoading(false); }
  };

  const badgeClass = (TYPE_BADGE[event.type] || TYPE_BADGE.block) + ' text-xs px-2.5 py-1 rounded-full font-medium';

  return (
    <Dialog open={true} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" aria-hidden="true" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
          <div className="flex items-start justify-between mb-4">
            <span className={badgeClass}>{TYPE_LABELS[event.type] || event.type}</span>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none -mt-1">&times;</button>
          </div>
          <DialogTitle className="text-lg font-semibold text-gray-800 mb-4">{event.title || 'Blocked'}</DialogTitle>
          <div className="space-y-2 text-sm mb-6">
            <div className="flex justify-between">
              <span className="text-gray-500">Check-in</span>
              <span className="font-medium text-gray-800">{fmtDate(event.startDate)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Check-out</span>
              <span className="font-medium text-gray-800">{fmtDate(event.endDate)}</span>
            </div>
          </div>
          <button onClick={handleDelete} disabled={loading}
            className="w-full px-4 py-2.5 bg-red-50 text-red-600 text-sm rounded-lg hover:bg-red-100 disabled:opacity-50 border border-red-200 font-medium transition-colors">
            {loading ? 'Deleting...' : 'Delete Event'}
          </button>
        </DialogPanel>
      </div>
    </Dialog>
  );
}