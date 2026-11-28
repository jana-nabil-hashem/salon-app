export interface PageMeta {
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
}

export interface ApiSuccess<T> {
  readonly success: true;
  readonly data: T;
  readonly message?: string;
  readonly meta?: PageMeta;
}

export interface FieldError {
  readonly field: string;
  readonly message: string;
}

export interface ApiFailure {
  readonly success: false;
  readonly message: string;
  readonly errors?: readonly FieldError[];
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
