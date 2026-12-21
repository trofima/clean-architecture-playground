import { DestroyRef, Directive, ElementRef, afterNextRender, inject, input, output } from '@angular/core';

const scrollDownKeys = new Set(['ArrowDown', 'PageDown', 'End', ' ']);

// Emits `endReached` when the page is scrolled to within `threshold` pixels of its end, checked as the user scrolls
// and as the host element (the page content) or the window changes size. Like a native list's "end reached", it emits
// once for each height of the content: a load that adds nothing, a failed one, is not repeated until the user scrolls
// away and back, or tries to scroll further down at the end. While it cannot load, the end is not taken as reached.
@Directive({ selector: '[appEndReached]' })
export class EndReached {
  readonly canLoad = input.required<boolean>();
  readonly threshold = input(50);
  readonly endReached = output();

  constructor() {
    const element: HTMLElement = inject(ElementRef).nativeElement;
    const endReachListening = new AbortController();
    inject(DestroyRef).onDestroy(() => endReachListening.abort());

    // The content's own height: the page is never shorter than the window, so only the content tells it grew
    let reachedAtHeight: number | undefined;
    const atEnd = () =>
      element.offsetHeight > 0 &&
      document.documentElement.scrollHeight - window.scrollY - window.innerHeight <= this.threshold();
    const load = () => {
      reachedAtHeight = element.offsetHeight;
      this.endReached.emit();
    };
    // At the end, loads once for each height of the content
    const check = () => {
      if (!atEnd()) reachedAtHeight = undefined;
      else if (reachedAtHeight !== element.offsetHeight && this.canLoad()) load();
    };
    // Trying to scroll further down at the end loads again
    const retry = () => {
      if (atEnd() && this.canLoad()) load();
    };

    afterNextRender(() => {
      if (endReachListening.signal.aborted) return;
      const options = { passive: true, signal: endReachListening.signal };
      window.addEventListener('scroll', check, options);
      window.addEventListener('resize', check, options);
      onScrollDownAttempt(retry, options);
      const resizeObserver = new ResizeObserver(check);
      resizeObserver.observe(element);
      endReachListening.signal.addEventListener('abort', () => resizeObserver.disconnect());
    });
  }
}

// Calls `listener` each time the user tries to scroll down, whether the page can move or not
const onScrollDownAttempt = (listener: () => void, options: AddEventListenerOptions) => {
  onScrollDownKey(listener, options);
  onWheelDown(listener, options);
  onSwipeUp(listener, options);
};

// A held key repeats: only its first press counts
const onScrollDownKey = (listener: () => void, options: AddEventListenerOptions) => {
  window.addEventListener(
    'keydown',
    (event) => {
      if (!event.repeat && scrollDownKeys.has(event.key)) listener();
    },
    options,
  );
};

// One turn of the wheel sends many events: only the first counts, until the mouse moves
const onWheelDown = (listener: () => void, options: AddEventListenerOptions) => {
  let counted = false;
  window.addEventListener(
    'wheel',
    (event) => {
      if (event.deltaY <= 0 || counted) return;
      counted = true;
      listener();
    },
    options,
  );
  window.addEventListener(
    'pointermove',
    () => {
      counted = false;
    },
    options,
  );
};

// One swipe sends many moves: only the first upward one counts, until the next touch
const onSwipeUp = (listener: () => void, options: AddEventListenerOptions) => {
  let startY: number | undefined;
  window.addEventListener(
    'touchstart',
    (event) => {
      startY = event.touches[0]!.clientY;
    },
    options,
  );
  window.addEventListener(
    'touchmove',
    (event) => {
      if (startY === undefined || event.touches[0]!.clientY >= startY) return;
      startY = undefined;
      listener();
    },
    options,
  );
};
