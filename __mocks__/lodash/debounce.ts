export default function debounce<Args extends unknown[], Result>(
  callback: (...args: Args) => Result,
  _wait?: number,
) {
  return Object.assign((...args: Args) => callback(...args), {
    cancel: () => {},
  });
}
