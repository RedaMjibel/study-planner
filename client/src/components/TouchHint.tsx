/** Shown only where a finger is the main way to point. */
export default function TouchHint() {
  return <span className="hidden [@media(pointer:coarse)]:inline"> To drag with a finger, hold it still first.</span>;
}
