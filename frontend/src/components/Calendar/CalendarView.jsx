import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { getEvents } from '../../services/api';

const EVENT_COLORS = {
  direct: { bg: '#3b82f6', border: '#2563eb' },
  airbnb: { bg: '#ef4444', border: '#dc2626' },
  block:  { bg: '#6b7280', border: '#4b5563' },
};

const toDateStr = (d) => d.toISOString().split('T')[0];

export default function CalendarView({ calendarRef, onDateClick, onSelect, onEventClick }) {
  const fetchEvents = async (fetchInfo, successCallback, failureCallback) => {
    try {
      const events = await getEvents(toDateStr(fetchInfo.start), toDateStr(fetchInfo.end));
      successCallback(
        events.map(e => ({
          id: e.id,
          title: e.title || (e.type === 'block' ? 'Blocked' : 'Guest'),
          start: e.startDate,
          end: e.endDate,
          backgroundColor: (EVENT_COLORS[e.type] || EVENT_COLORS.block).bg,
          borderColor: (EVENT_COLORS[e.type] || EVENT_COLORS.block).border,
          textColor: '#ffffff',
          extendedProps: e,
        }))
      );
    } catch (err) {
      failureCallback(err);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <FullCalendar
        ref={calendarRef}
        plugins={[dayGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        events={fetchEvents}
        dateClick={onDateClick}
        select={onSelect}
        eventClick={onEventClick}
        selectable
        selectMirror
        height="auto"
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          right: 'dayGridMonth,dayGridWeek',
        }}
        eventDisplay="block"
      />
    </div>
  );
}
