module.exports = (err, req, res, next) => {
  console.error(err.message);
  const clientErrors = ['not available', 'required', 'must be before', 'not found'];
  const status = clientErrors.some(s => err.message.toLowerCase().includes(s)) ? 400 : 500;
  res.status(status).json({ error: err.message });
};
