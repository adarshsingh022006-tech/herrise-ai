export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const issues = result.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return res.status(400).json({
        error: issues[0]?.message || 'Invalid request input.',
        details: issues,
      });
    }
    req.validated = result.data;
    return next();
  };
}

export function errorHandler(err, req, res, _next) {
  const status = err.statusCode || err.status || 500;
  const message =
    status >= 500
      ? 'An unexpected server error occurred. Please try again.'
      : err.message || 'Request failed.';

  if (status >= 500) {
    console.error('[Error]', err.message);
  }

  res.status(status).json({ error: message });
}
