/**
 * utils/apiResponse.js
 * ─────────────────────────────────────────────────────────
 * "Don't force the client to guess." — every response from
 * this API follows the same predictable JSON envelope,
 * regardless of endpoint. Reduces cognitive load for any
 * frontend developer consuming this API (DX principle).
 * ─────────────────────────────────────────────────────────
 *
 * Success shape:
 * { success: true, data: <payload>, meta?: {...} }
 *
 * Error shape:
 * { success: false, error: { message, code, details? } }
 */

class ApiResponse {
  static success(res, statusCode, data, meta = null) {
    const body = { success: true, data };
    if (meta) body.meta = meta;
    return res.status(statusCode).json(body);
  }

  static error(res, statusCode, message, code = 'ERROR', details = null) {
    const body = {
      success: false,
      error: { message, code },
    };
    if (details) body.error.details = details;
    return res.status(statusCode).json(body);
  }
}

module.exports = ApiResponse;
