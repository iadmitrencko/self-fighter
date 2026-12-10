import { useEffect, useRef, type ReactNode, type RefObject } from 'react';

// One screen of the game inside the frame of the site. The browser tab shows its title.
export function Screen({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} — Self-Fighter`;
  }, [title]);

  return <div className="screen">{children}</div>;
}

// The heading takes the focus when a screen opens, so a screen reader starts reading from it. `ref`
// lets the screen give it the focus again, such as after the thing that had it is gone.
export function Title({
  children,
  className,
  ref,
}: {
  children: ReactNode;
  className?: string;
  ref?: RefObject<HTMLHeadingElement | null>;
}) {
  const own = useRef<HTMLHeadingElement>(null);
  const heading = ref ?? own;

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [heading]);

  return (
    <h1 ref={heading} tabIndex={-1} className={className}>
      {children}
    </h1>
  );
}
