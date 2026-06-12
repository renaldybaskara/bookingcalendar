import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { useState, useEffect } from 'react';
import { createBooking, blockDates } from '../../services/api';

const addDay = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
};

export default function EntryModal({ open, start, end, onClose, onSaved }) {
  const [type, setType] = useState('booking');
  const [guestName, setGuestName] = useState('');
  const [reason, setReason] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setType('booking');
      setGuestName('');
      setReason('');
      setStartDate(start || '');
      setEndDate(end || '');
      setError('');
    }
  }, [open, start, end]);

  const handleStartChange = (val) => {
    setStartDate(val);
    if (endDate && endDate <= val) setEndDate(addDay(val));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (type === 'booking') {
        await createBooking({ guestName, startDate, endDate });
      } else {
        await blockDates({ reason, startDate, endDate });
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const nights = startDate && endDate
    ? Math.round((new Date(endDate) - new Date(startDate)) / 86400000)
    : 0;

  return (
    <Dialog open={open} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" aria-hidden="true" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
          <DialogTitle className="text-lg font-semibold text-gray-800 mb-4">New Calendar Entry</DialogTitle>

          {/* Type toggle */}
          <div className="flex rounded-lg border border-gray-200 p-1 mb-5 bg-gray-50">
            <button
              type="button"
              onClick={() => setType('booking')}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                type === 'booking'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Guest Booking
            </button>
            <button
              type="button"
              onClick={() => setType('block')}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                type === 'block'
                  ? 'bg-gray-700 text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Block Dates
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {type === 'booking' ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Guest Name *</label>
                <input
                  type="text"
                  value={guestName}
                  onChange={e => setGuestName(e.target.value)}
                  required
                  autoFocus
                  placeholder="Enter guest name"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason (optional)</label>
                <input
                  type="text"
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  autoFocus
                  placeholder="e.g. Maintenance, Personal use"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Check-in *</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={e => handleStartChange(e.target.value)}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Check-out *</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  required
                  min={addDay(startDate)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {nights > 0 && (
              <p className="text-xs text-gray-500 text-center">
                {nights} night{nights > 1 ? 's' : ''} — check-in 14:00, check-out 12:00
              </p>
            )}

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 font-medium">
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className={`px-5 py-2 text-white text-sm rounded-lg disabled:opacity-50 font-medium transition-colors ${
                  type === 'booking' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-700 hover:bg-gray-800'
                }`}
              >
                {loading ? 'Saving...' : type === 'booking' ? 'Save Booking' : 'Block Dates'}
              </button>
            </div>
          </form>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
