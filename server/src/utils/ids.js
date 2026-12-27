import { AppError } from './errors.js'

export function requireObjectId(parameter) {
  return (req, res, next) => {
    if (!/^[a-f\d]{24}$/i.test(req.params[parameter] || '')) {
      return next(new AppError(400, 'Invalid record ID.', 'INVALID_ID'))
    }
    next()
  }
}
