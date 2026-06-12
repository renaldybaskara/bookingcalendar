import { useState, useRef } from 'react';
import CalendarView from './components/Calendar/CalendarView';
import EntryModal from './components/EntryModal/EntryModal';
import SyncPanel from './components/SyncPanel/SyncPanel';
import EventDetail from './components/EventDetail/EventDetail';

const addDay = (dateStr) => {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
};

export default function App() {
  const calendarRef = useRef(null);
  const [entryModal, setEntryModal] = useState({ open: false, start: '', end: '' });
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [syncOpen, setSyncOpen] = useState(false);

  const refetch = () => calendarRef.current?.getApi().refetchEvents();

  const handleDateClick = (info) => {
    setEntryModal({ open: true, start: info.dateStr, end: addDay(info.dateStr) });
  };

  const handleSelect = (info) => {
    setEntryModal({ open: true, start: info.startStr, end: info.endStr });
  };

  const handleEventClick = (info) => {
    setSelectedEvent(info.event.extendedProps);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">&#x1F4C5;</span>
            <h1 className="text-xl font-semibold text-gray-800">Booking Calendar</h1>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setEntryModal({ open: true, start: '', end: '' })}
              className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 font-medium transition-colors"
            >
              + New Entry
            </button>
            <button
              onClick={() => setSyncOpen(!syncOpen)}
              className={'px-4 py-2 text-sm rounded-lg border font-medium transition-colors ' + (syncOpen ? 'bg-gray-100 border-gray-300 text-gray-700' : 'border-gray-300 text-gray-600 hover:bg-gray-50')}
            >
              &#x2699; Sync Settings
            </button>
          </div>
        </div>
      </header>

      {syncOpen && (
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="max-w-7xl mx-auto">
            <SyncPanel onSynced={refetch} />
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-6 py-6">
        <CalendarView
          calendarRef={calendarRef}
          onDateClick={handleDateClick}
          onSelect={handleSelect}
          onEventClick={handleEventClick}
        />
        <div className="mt-4 flex gap-6 text-sm text-gray-500">
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-blue-500 inline-block" />
            Guest Booking
          </span>
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500 inline-block" />
            Airbnb
          </span>
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-gray-500 inline-block" />
            Blocked
          </span>
        </div>
      </main>

      <EntryModal
        open={entryModal.open}
        start={entryModal.start}
        end={entryModal.end}
        onClose={() => setEntryModal(m => ({ ...m, open: false }))}
        onSaved={refetch}
      />
      {selectedEvent && (
        <EventDetail
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onDeleted={() => { setSelectedEvent(null); refetch(); }}
        />
      )}
    </div>
  );
}
