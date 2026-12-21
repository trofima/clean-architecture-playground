import { assert, vi } from 'vitest';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EndReached } from './end-reached';

// jsdom lays nothing out: the page's measures are made up, the window is 800px tall
const windowHeight = 800;
const threshold = 50;
const page = { contentHeight: 3000 };

@Component({
  imports: [EndReached],
  template: `<div appEndReached [canLoad]="possible()" [threshold]="threshold" (endReached)="count = count + 1"></div>`,
})
class Content {
  readonly possible = signal(true);
  readonly threshold = threshold;
  count = 0;
}

const scrollTo = (scrollY: number) => {
  vi.stubGlobal('scrollY', scrollY);
  window.dispatchEvent(new Event('scroll'));
};

// Scrolls to `before` pixels short of the end of the page, which is never shorter than the window
const scrollToEnd = ({ before = 0 } = {}) =>
  scrollTo(Math.max(page.contentHeight, window.innerHeight) - window.innerHeight - before);

const resizeWindow = (height: number) => {
  vi.stubGlobal('innerHeight', height);
  window.dispatchEvent(new Event('resize'));
};

const resizeContent = (height: number) => {
  page.contentHeight = height;
  vi.mocked(ResizeObserver).mock.calls[0]![0]([], {} as ResizeObserver);
};

const press = (key: string, { repeat = false } = {}) =>
  window.dispatchEvent(new KeyboardEvent('keydown', { key, repeat }));

const turnWheel = (deltaY = 100) => window.dispatchEvent(new WheelEvent('wheel', { deltaY }));

const moveMouse = () => window.dispatchEvent(new Event('pointermove'));

const touch = (type: string, clientY: number) => {
  const event = new Event(type);
  Object.defineProperty(event, 'touches', { value: [{ clientY }] });
  window.dispatchEvent(event);
};

const swipe = ({ up }: { up: boolean }) => {
  const step = up ? -50 : 50;
  touch('touchstart', 500);
  touch('touchmove', 500 + step);
  touch('touchmove', 500 + 2 * step);
};

const setPossible = (fixture: ComponentFixture<Content>, possible: boolean) => {
  fixture.componentInstance.possible.set(possible);
  fixture.detectChanges();
};

const render = async () => {
  const fixture = TestBed.createComponent(Content);
  await fixture.whenStable();
  return fixture;
};

suite('end reached', () => {
  beforeEach(() => {
    page.contentHeight = 3000;
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => page.contentHeight);
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(() =>
      Math.max(page.contentHeight, window.innerHeight),
    );
    vi.stubGlobal('innerHeight', windowHeight);
    vi.stubGlobal('scrollY', 0);
    vi.stubGlobal(
      'ResizeObserver',
      vi.fn(function () {
        return { observe: vi.fn(), disconnect: vi.fn() };
      }),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test('load, when the page is scrolled near its end', async () => {
    const fixture = await render();
    scrollToEnd({ before: threshold + 1 });
    assert.equal(fixture.componentInstance.count, 0);

    scrollToEnd({ before: threshold });

    assert.equal(fixture.componentInstance.count, 1);
  });

  test('load, when the content does not fill the window', async () => {
    const fixture = await render();

    resizeContent(300);

    assert.equal(fixture.componentInstance.count, 1);
  });

  test('load, when the window grows to show the end', async () => {
    const fixture = await render();
    resizeWindow(page.contentHeight - threshold - 1);
    assert.equal(fixture.componentInstance.count, 0);

    resizeWindow(page.contentHeight - threshold);

    assert.equal(fixture.componentInstance.count, 1);
  });

  test('load again, when the content grows and its end is still near', async () => {
    const fixture = await render();
    resizeContent(300);

    resizeContent(600);

    assert.equal(fixture.componentInstance.count, 2);
  });

  test('do not load again, while the page stays at its end without growing', async () => {
    const fixture = await render();
    scrollToEnd();

    scrollToEnd({ before: threshold - 10 });
    resizeContent(3000);

    assert.equal(fixture.componentInstance.count, 1);
  });

  test('load again, once the page is scrolled away from its end and back', async () => {
    const fixture = await render();
    scrollToEnd();

    scrollToEnd({ before: threshold + 1 });
    scrollToEnd();

    assert.equal(fixture.componentInstance.count, 2);
  });

  test('do not take the end as reached, while it cannot load', async () => {
    const fixture = await render();
    setPossible(fixture, false);
    scrollToEnd();
    assert.equal(fixture.componentInstance.count, 0);
    setPossible(fixture, true);

    scrollToEnd({ before: threshold - 10 });

    assert.equal(fixture.componentInstance.count, 1);
  });

  test('load again, once for each press of a key that scrolls down at the end, but not a held one', async () => {
    const fixture = await render();
    scrollToEnd();

    press('ArrowDown');
    press('PageDown');
    press('End');
    press(' ');
    press('ArrowDown', { repeat: true });
    press('ArrowUp');
    press('a');

    assert.equal(fixture.componentInstance.count, 5);
  });

  test('load again, once for a wheel turn down at the end, until the mouse moves', async () => {
    const fixture = await render();
    scrollToEnd();

    turnWheel();
    turnWheel();
    turnWheel(-100);
    moveMouse();
    turnWheel(-100);
    turnWheel();

    assert.equal(fixture.componentInstance.count, 3);
  });

  test('load again, once for each upward swipe at the end', async () => {
    const fixture = await render();
    scrollToEnd();

    swipe({ up: true });
    swipe({ up: false });
    swipe({ up: true });

    assert.equal(fixture.componentInstance.count, 3);
  });

  test('do not load on a try to scroll further down, away from the end or while it cannot load', async () => {
    const fixture = await render();
    press('End');
    scrollToEnd();
    scrollTo(0);
    scrollToEnd();
    setPossible(fixture, false);

    press('End');
    turnWheel();
    swipe({ up: true });

    assert.equal(fixture.componentInstance.count, 2);
  });

  test('stop loading, once destroyed', async () => {
    const fixture = await render();

    fixture.destroy();
    scrollToEnd();

    assert.equal(fixture.componentInstance.count, 0);
    assert.equal(vi.mocked(ResizeObserver).mock.results[0]!.value.disconnect.mock.calls.length, 1);
  });
});
