import { useState, useEffect } from 'react';
import { getFeeds, addFeed, deleteFeed, syncFeed, syncAllFeeds } from '../../services/api';
import { format } from 'date-fns';

const fmtSynced = (d) => { try { return format(new Date(d), 'MMM d, HH:mm'); } catch { return '—'; } };

export default function SyncPanel({ onSynced }) {
  const [feeds, setFeeds] = useState([]);
  const [newUrl, setNewUrl] = useState('');
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingId, setSyncingId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { loadFeeds(); }, []);

  const loadFeeds = async () => {
    try { setFeeds(await getFeeds()); } catch { setError('Failed to load feeds'); }
  };

  const handleAdd = async (e) => {
    e.preventDefault(); setError(''); setAdding(true);
    try { await addFeed({ url: newUrl, name: newName }); setNewUrl(''); setNewName(''); await loadFeeds(); onSynced(); }
    catch (err) { setError(err.response?.data?.error || err.message); }
    finally { setAdding(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this feed and all its imported events?')) return;
    try { await deleteFeed(id); await loadFeeds(); onSynced(); }
    catch (err) { setError(err.message); }
  };

  const handleSync = async (id) => {
    setSyncingId(id); setError('');
    try { await syncFeed(id); await loadFeeds(); onSynced(); }
    catch (err) { setError(err.message); }
    finally { setSyncingId(null); }
  };

  const handleSyncAll = async () => {
    setSyncingAll(true); setError('');
    try { await syncAllFeeds(); await loadFeeds(); onSynced(); }
    catch (err) { setError(err.message); }
    finally { setSyncingAll(false); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-gray-700">iCal Sync Feeds</h2>
        {feeds.length > 0 && (
          <button onClick={handleSyncAll} disabled={syncingAll}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500 text-white text-xs rounded-lg hover:bg-rose-600 disabled:opacity-50 font-medium">
            <span>{syncingAll ? '↻' : '↻'}</span>
            {syncingAll ? 'Syncing...' : 'Sync All'}
          </button>
        )}
      </div>
      {error && <p className="text-sm text-red-600 mb-3 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
      {feeds.length === 0 ? (
        <p className="text-sm text-gray-400 mb-4">No feeds yet. Add your Airbnb iCal URL below.</p>
      ) : (
        <div className="space-y-2 mb-4">
          {feeds.map(feed => (
            <div key={feed.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-100">
              <div className="w-2 h-2 rounded-full bg-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{feed.name}</p>
                <p className="text-xs text-gray-400 truncate">{feed.url}</p>
                {feed.lastSynced && <p className="text-xs text-gray-400">Synced {fmtSynced(feed.lastSynced)}</p>}
              </div>
              <button onClick={() => handleSync(feed.id)} disabled={syncingId === feed.id}
                className="text-xs text-blue-600 hover:text-blue-800 disabled:opacity-50 font-medium px-2 py-1 rounded hover:bg-blue-50">
                {syncingId === feed.id ? '...' : '↻ Sync'}
              </button>
              <button onClick={() => handleDelete(feed.id)}
                className="text-xs text-red-400 hover:text-red-600 px-2 py-1 rounded hover:bg-red-50">&#x2715;</button>
            </div>
          ))}
        </div>
      )}
      <form onSubmit={handleAdd} className="flex gap-2 flex-wrap">
        <input type="text" value={newName} onChange={e => setNewName(e.target.value)} required
          placeholder="Feed name (e.g. Villa 1)"
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-44" />
        <input type="url" value={newUrl} onChange={e => setNewUrl(e.target.value)} required
          placeholder="Airbnb iCal URL"
          className="flex-1 min-w-0 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        <button type="submit" disabled={adding}
          className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium whitespace-nowrap">
          {adding ? 'Adding...' : '+ Add Feed'}
        </button>
      </form>
    </div>
  );
}