// Simple class name utility without external dependencies
export function cn(...inputs) {
  return inputs
    .flat()
    .filter((x) => typeof x === 'string')
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}