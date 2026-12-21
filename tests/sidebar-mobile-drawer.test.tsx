import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';

import { Sidebar, SidebarProvider } from '@/components/ui/sidebar';

const setViewport = (innerWidth: number) => {
  (globalThis as unknown as { window: unknown }).window = {
    innerWidth,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
};

const render = () => renderToStaticMarkup(
  <SidebarProvider>
    <Sidebar collapsible="icon">
      <span>nav</span>
    </Sidebar>
  </SidebarProvider>,
);

describe('sidebar responsive behaviour', () => {
  afterEach(() => {
    delete (globalThis as unknown as { window?: unknown }).window;
  });

  it('renders a closed, inert off-canvas drawer below 768px instead of a permanent column', () => {
    setViewport(390);
    const html = render();

    expect(html).toContain('data-mobile="true"');
    expect(html).toContain('data-open="false"');
    expect(html).toContain('-translate-x-full');
    expect(html).toContain('inert');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('sidebar-backdrop');
    expect(html).not.toContain('w-[var(--sidebar-width');
  });

  it('keeps the permanent sidebar column on desktop widths', () => {
    setViewport(1440);
    const html = render();

    expect(html).not.toContain('data-mobile');
    expect(html).toContain('data-collapsed="false"');
    expect(html).toContain('w-[var(--sidebar-width');
  });
});
