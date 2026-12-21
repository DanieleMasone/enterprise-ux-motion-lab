/** Bypasses repeated navigation and moves focus to a focusable content target. */
export function SkipLink({ targetId }: { targetId: string }) {
  return <a className="skip-link" href={`#${targetId}`}>Skip to main content</a>;
}
