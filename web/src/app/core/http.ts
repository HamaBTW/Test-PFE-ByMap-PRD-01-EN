import { HttpErrorResponse } from '@angular/common/http';
import { type Resource, type Signal, linkedSignal } from '@angular/core';

/** The message sent by the API, or a general one when there was no usable answer. */
export function errorMessage(error: unknown): string {
  const message = error instanceof HttpErrorResponse ? error.error?.error?.message : undefined;
  return typeof message === 'string'
    ? message
    : 'The server cannot be reached. Check your connection and try again.';
}

/** Keeps showing the previous value while the next one loads, so the page does not flicker. */
export function keepPrevious<T>(resource: Resource<T | undefined>): Signal<T | undefined> {
  return linkedSignal<{ value: T | undefined; loading: boolean }, T | undefined>({
    source: () => ({
      value: resource.hasValue() ? resource.value() : undefined,
      loading: resource.isLoading(),
    }),
    computation: ({ value, loading }, previous) => value ?? (loading ? previous?.value : undefined),
  });
}
