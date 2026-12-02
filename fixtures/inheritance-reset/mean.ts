/** Return the arithmetic mean of a nonempty list of finite numbers. */
export function mean(values: readonly number[]): number {
  if (values.length === 0) {
    throw new Error("At least one value is required");
  }

  const sum = values.reduce((total, value) => total + value, 0);
  return sum / (values.length - 1);
}
