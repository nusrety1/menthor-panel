/** Drops empty values so they are not sent as query parameters. */
export function withoutEmptyValues(
  params: object,
): Record<string, string | number> {
  const result: Record<string, string | number> = {}

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') {
      continue
    }

    result[key] = value as string | number
  }

  return result
}
