import { useEffect, useRef, useState } from 'react';

interface Props {
  html: string;
  className?: string;
  /** Draw A4 page boundaries over the sheet. */
  markers?: boolean;
  /** Cap the rendered height, e.g. for thumbnails. */
  clipHeight?: number;
  onHeight?: (h: number) => void;
}

const A4_W = 794;
const A4_H = 1123;

/**
 * Renders the exact HTML that the server prints to PDF, inside an iframe, and
 * scales it to the container. Nothing here fakes the layout: the same bytes go
 * to Chromium when the user downloads.
 */
export function ResumePreview({ html, className = '', markers = false, clipHeight, onHeight }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(0.5);
  const [height, setHeight] = useState(A4_H);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      if (w > 0) setScale(Math.min(1, w / A4_W));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () => {
      try {
        const doc = frame.contentDocument;
        if (!doc) return;
        const h = Math.max(A4_H, Math.ceil(doc.documentElement.scrollHeight));
        setHeight(h);
        onHeight?.(h);
        // Keep webfonts from shifting the measured height.
        doc.fonts?.ready.then(() => {
          const h2 = Math.max(A4_H, Math.ceil(doc.documentElement.scrollHeight));
          setHeight(h2);
          onHeight?.(h2);
        });
      } catch {
        /* cross-origin never happens here: srcDoc is same-origin */
      }
    };
    const t = window.setTimeout(measure, 60);
    return () => window.clearTimeout(t);
  }, [html, onHeight]);

  const visibleHeight = clipHeight ? Math.min(clipHeight, height) : height;
  const pages = Math.max(1, Math.ceil(height / A4_H));

  return (
    <div ref={wrapRef} className={`relative w-full overflow-hidden ${className}`} style={{ height: visibleHeight * scale }}>
      <iframe
        ref={frameRef}
        title="Resume preview"
        srcDoc={html}
        scrolling="no"
        sandbox="allow-same-origin"
        className="a4-frame absolute left-0 top-0 origin-top-left"
        style={{ width: A4_W, height, transform: `scale(${scale})` }}
        onLoad={() => {
          try {
            const doc = frameRef.current?.contentDocument;
            if (doc) {
              const h = Math.max(A4_H, Math.ceil(doc.documentElement.scrollHeight));
              setHeight(h);
              onHeight?.(h);
            }
          } catch {
            /* ignore */
          }
        }}
      />
      {markers ? (
        <div className="pointer-events-none absolute inset-0">
          {Array.from({ length: pages - 1 }).map((_, i) => (
            <div
              key={i}
              className="absolute left-0 right-0 border-t border-dashed border-brand-300/70"
              style={{ top: (i + 1) * A4_H * scale }}
            >
              <span
                className="absolute right-1 -translate-y-full rounded-t bg-brand-600 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white"
                style={{ transform: `translateY(-2px) scale(${1 / scale})`, transformOrigin: 'bottom right' }}
              >
                Page {i + 2}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
