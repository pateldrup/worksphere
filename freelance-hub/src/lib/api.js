import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { ZodError } from "zod";

/**
 * Validates whether a given string is a valid 24-character hexadecimal MongoDB ObjectId.
 * @param {any} id - The ID to validate
 * @returns {boolean}
 */
export function isValidObjectId(id) {
  if (!id || typeof id !== "string") return false;
  return mongoose.Types.ObjectId.isValid(id) && /^[0-9a-fA-F]{24}$/.test(id);
}

/**
 * Escapes special regex characters in a query string to prevent regex injection attacks.
 * @param {string} str - Raw search query string
 * @returns {string} Sanitized string safe for new RegExp()
 */
export function escapeRegex(str) {
  if (!str || typeof str !== "string") return "";
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Builds a standardized API success JSON response: { success: true, data }
 * @param {any} data - Response payload
 * @param {number} status - HTTP status code (defaults to 200)
 * @returns {NextResponse}
 */
export function successResponse(data, status = 200) {
  return NextResponse.json(
    {
      success: true,
      data,
    },
    { status }
  );
}

/**
 * Builds a standardized API error JSON response: { success: false, message, details }
 * Also includes `error` alias for maximum client backward compatibility.
 * @param {string} message - Human-readable error description
 * @param {number} status - HTTP status code (defaults to 500)
 * @param {any} details - Optional field-level error details or metadata
 * @returns {NextResponse}
 */
export function errorResponse(message, status = 500, details = null) {
  const responseBody = {
    success: false,
    message,
    error: message,
  };

  if (details !== null && details !== undefined) {
    responseBody.details = details;
  }

  return NextResponse.json(responseBody, { status });
}

/**
 * Global API error handling dispatcher mapping exceptions to standardized HTTP status codes:
 *  - 400: Zod validation errors & Mongoose CastErrors
 *  - 409: Duplicate key conflicts (e.g. duplicate client email with friendly message)
 *  - 500: Unexpected internal server errors
 *
 * @param {any} err - The caught error
 * @returns {NextResponse}
 */
export function handleError(err) {
  // 1. Zod Validation Error (400)
  if (err instanceof ZodError || err?.name === "ZodError") {
    const errorDetails = err.errors || err.issues || err;
    const firstErrorMessage =
      Array.isArray(errorDetails) && errorDetails[0]?.message
        ? errorDetails[0].message
        : "Validation Error";

    return errorResponse(
      firstErrorMessage,
      400,
      errorDetails
    );
  }

  // 2. Mongoose CastError / Invalid ObjectId (400)
  if (err?.name === "CastError") {
    return errorResponse(
      `Invalid identifier format for field '${err.path || "id"}': ${err.value}`,
      400,
      {
        path: err.path,
        value: err.value,
        kind: err.kind,
      }
    );
  }

  // 3. Mongoose Schema Validation Error (400)
  if (err?.name === "ValidationError") {
    const details = Object.keys(err.errors || {}).reduce((acc, field) => {
      acc[field] = err.errors[field].message;
      return acc;
    }, {});

    const firstMsg = Object.values(details)[0] || "Validation Error";
    return errorResponse(firstMsg, 400, details);
  }

  // 4. Mongoose Duplicate Key Error (409) - Friendly message, not raw Mongo E11000
  if (err?.code === 11000) {
    if (err.keyPattern?.email || err.keyValue?.email) {
      const email = err.keyValue?.email || "specified";
      return errorResponse(
        `A client with email "${email}" already exists.`,
        409,
        { field: "email", value: email }
      );
    }
    const duplicateFields = Object.keys(err.keyPattern || {}).join(", ");
    return errorResponse(
      `A record with this ${duplicateFields || "value"} already exists.`,
      409,
      err.keyValue
    );
  }

  // 5. Unknown Server Errors (500)
  const message =
    process.env.NODE_ENV === "development"
      ? err?.message || "An unexpected error occurred."
      : "Internal Server Error";

  return errorResponse(message, 500);
}
