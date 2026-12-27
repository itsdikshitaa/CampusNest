export class AppError extends Error {
  constructor(status, message, code) {
    super(message)
    this.status = status
    this.code = code
  }
}

export const asyncHandler = handler => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next)
}

export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const parsed = schema.safeParse(req[source])
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      return res.status(400).json({ error: issue.message, field: issue.path.join('.') })
    }
    req.validated = req.validated || {}
    req.validated[source] = parsed.data
    next()
  }
}
