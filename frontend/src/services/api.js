import axios from 'axios';

const client = axios.create({ baseURL: '/api' });

export const getEvents = async (start, end) => {
  const { data } = await client.get('/events', { params: { start, end } });
  return data;
};

export const createBooking = async (payload) => {
  const { data } = await client.post('/events/booking', payload);
  return data;
};

export const blockDates = async (payload) => {
  const { data } = await client.post('/events/block', payload);
  return data;
};

export const deleteEvent = async (id) => {
  await client.delete(`/events/${id}`);
};

export const getFeeds = async () => {
  const { data } = await client.get('/feeds');
  return data;
};

export const addFeed = async (payload) => {
  const { data } = await client.post('/feeds', payload);
  return data;
};

export const deleteFeed = async (id) => {
  await client.delete(`/feeds/${id}`);
};

export const syncFeed = async (id) => {
  const { data } = await client.post(`/feeds/${id}/sync`);
  return data;
};

export const syncAllFeeds = async () => {
  const { data } = await client.post('/feeds/sync-all');
  return data;
};
