export class HttpError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function sendError(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) {
    if (error.status === 429) res.set('Retry-After', '60');
    return res.status(error.status).json({ message: error.message, fields: error.fields });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Send a valid JSON object.' });
  }
  if (error.status === 413) {
    return res.status(413).json({ message: 'This request is too large.' });
  }
  if (error.status === 415) {
    return res.status(415).json({ message: 'Send the request as JSON.' });
  }
  // Database/driver errors can include connection details.
  console.error('Request failed:', error.name, error.code ?? '');
  res.status(500).json({ message: 'The server could not complete the request. Try again shortly.' });
}
