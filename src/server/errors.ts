export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public fields?: Record<string, string>) {
    super(message);
  }
}
export const notFound = (what: string) => new ApiError(404, "NOT_FOUND", `${what} was not found.`);
export const proRequired = (message: string) => new ApiError(403, "PRO_REQUIRED", message);
