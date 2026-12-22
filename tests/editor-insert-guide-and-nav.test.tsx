import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { EditorInsertGuide } from '@/features/survey-editor/components/EditorInsertGuide';
import { buildSidebarNavItems } from '@/components/navigation/sidebar-nav-items';

describe('EditorInsertGuide', () => {
  const html = renderToStaticMarkup(<EditorInsertGuide label="Insert block here" onInsert={() => undefined} />);

  it('has exactly one interactive element: the "Insert block here" button', () => {
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toContain('data-testid="insert-block-button"');
    expect(html).toMatch(/<button[^>]*>[\s\S]*Insert block here[\s\S]*<\/button>/);
  });

  it('renders the divider lines outside the button and hides them from assistive tech', () => {
    const afterButton = html.slice(html.indexOf('</button>'));
    const beforeButton = html.slice(0, html.indexOf('<button'));
    expect(beforeButton).toContain('h-px');
    expect(afterButton).toContain('h-px');
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(2);
  });
});

describe('sidebar navigation without Settings', () => {
  it('omits Settings unless a handler is supplied', () => {
    expect(buildSidebarNavItems({ isAdmin: false }).map((item) => item.id)).toEqual(['dashboard']);
    expect(buildSidebarNavItems({ isAdmin: true }).map((item) => item.id)).toEqual(['dashboard', 'admin']);
    expect(buildSidebarNavItems({ isAdmin: false, onOpenSettings: () => undefined }).map((item) => item.id)).toEqual(['dashboard', 'settings']);
  });
});
