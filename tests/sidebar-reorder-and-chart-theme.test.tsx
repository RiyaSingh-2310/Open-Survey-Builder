import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';

import { clampVerticalTransform } from '@/features/survey-editor/lib/dnd-bounds';
import {
  applyProjectOrder,
  loadProjectOrder,
  saveProjectOrder,
} from '@/features/survey-editor/lib/project-order';
import { moveSurveyInOrganization } from '@/features/survey-editor/lib/sidebar-organization';
import { SidebarNavView } from '@/components/navigation/SidebarNav';
import { buildSidebarNavItems } from '@/components/navigation/sidebar-nav-items';
import { APP_NAME } from '@/components/navigation/SidebarBrand';
import { axisProps, chartColor, seriesColor, statusColor, tooltipProps } from '@/lib/chart-theme';
import type { Survey, SurveyOrganization } from '@/types/survey-organization';

const makeSurvey = (id: string, folderId: string | null = null): Survey => ({
  id,
  name: id,
  folderId,
  order: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
} as unknown as Survey);

const organization = (ids: string[]): SurveyOrganization => ({
  folders: [],
  unorganizedSurveys: ids.map((id) => makeSurvey(id)),
});

const ids = (org: SurveyOrganization) => org.unorganizedSurveys.map((survey) => survey.id);

describe('clampVerticalTransform', () => {
  const bounds = { top: 100, bottom: 300 };
  const dragging = { top: 120, height: 40 };

  it('keeps a drag inside the project list at both ends', () => {
    expect(clampVerticalTransform({ x: 0, y: 500, scaleX: 1, scaleY: 1 }, dragging, bounds).y).toBe(140);
    expect(clampVerticalTransform({ x: 0, y: -500, scaleX: 1, scaleY: 1 }, dragging, bounds).y).toBe(-20);
  });

  it('leaves movement inside the list untouched', () => {
    expect(clampVerticalTransform({ x: 5, y: 30, scaleX: 1, scaleY: 1 }, dragging, bounds)).toEqual({ x: 5, y: 30, scaleX: 1, scaleY: 1 });
  });

  it('does not invert when the list is shorter than the dragged row', () => {
    const result = clampVerticalTransform({ x: 0, y: 50, scaleX: 1, scaleY: 1 }, { top: 100, height: 80 }, { top: 100, bottom: 150 });
    expect(result.y).toBe(0);
  });
});

describe('project order', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as unknown as { localStorage: Storage }).localStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
      clear: () => store.clear(),
      key: () => null,
      length: 0,
    } as Storage;
  });

  it('moves a project to the position of the one it is dropped on (swap and last position)', () => {
    const start = organization(['a', 'b', 'c', 'd', 'e']);
    expect(ids(moveSurveyInOrganization(start, { activeId: 'a', overId: 'b' }))).toEqual(['b', 'a', 'c', 'd', 'e']);
    expect(ids(moveSurveyInOrganization(start, { activeId: 'a', overId: 'e' }))).toEqual(['b', 'c', 'd', 'e', 'a']);
  });

  it('remembers the order per account and re-applies it to freshly loaded data', () => {
    saveProjectOrder('user-1', organization(['c', 'a', 'b']));
    const loaded = applyProjectOrder(organization(['a', 'b', 'c']), loadProjectOrder('user-1'));
    expect(ids(loaded)).toEqual(['c', 'a', 'b']);
    expect(loaded.unorganizedSurveys.map((survey) => survey.order)).toEqual([0, 1, 2]);
    expect(ids(applyProjectOrder(organization(['a', 'b', 'c']), loadProjectOrder('user-2')))).toEqual(['a', 'b', 'c']);
  });

  it('keeps new projects on top and ignores deleted ones', () => {
    saveProjectOrder('user-1', organization(['c', 'x', 'a']));
    const loaded = applyProjectOrder(organization(['new', 'a', 'c']), loadProjectOrder('user-1'));
    expect(ids(loaded)).toEqual(['new', 'c', 'a']);
  });

  it('ignores corrupted storage', () => {
    localStorage.setItem('sb_project_order:user-1', '{not json');
    expect(loadProjectOrder('user-1')).toEqual({});
    localStorage.setItem('sb_project_order:user-1', JSON.stringify({ unorganized: [1, 2] }));
    expect(loadProjectOrder('user-1')).toEqual({});
  });
});

describe('sidebar navigation', () => {
  it('always lists Dashboard first and Settings, and Admin only for administrators', () => {
    expect(buildSidebarNavItems({ isAdmin: false, showSettings: true }).map((item) => item.id)).toEqual(['dashboard', 'settings']);
    const admin = buildSidebarNavItems({ isAdmin: true, showSettings: true });
    expect(admin.map((item) => item.id)).toEqual(['dashboard', 'admin', 'settings']);
    expect(admin[0].to).toBe('/dashboard');
    expect(admin[1].to).toBe('/admin');
    expect(admin[2].to).toBe('/settings');
  });

  it('renders the existing dashboard route and marks the active item', () => {
    const items = buildSidebarNavItems({ isAdmin: true, showSettings: true });
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <SidebarNavView items={items} activePath="/admin" />
      </MemoryRouter>,
    );
    expect(html).toContain('href="/dashboard"');
    expect(html).toContain('href="/admin"');
    expect(html).toMatch(/data-testid="sidebar-nav-admin"[^>]*aria-current="page"|aria-current="page"[^>]*data-testid="sidebar-nav-admin"/);
    expect(html).toContain('href="/settings"');
    expect(html).toContain('Settings');
  });

  it('uses the app name as the brand', () => {
    expect(APP_NAME).toBe('Open Survey Builder');
  });
});

describe('chart theme', () => {
  it('uses design tokens only, so charts follow light and dark mode', () => {
    const everything = JSON.stringify({ chartColor, axisProps, tooltipProps, series: [0, 1, 2, 3, 4].map(seriesColor) });
    expect(everything).not.toMatch(/#[0-9a-fA-F]{3,6}\b/);
    expect(everything).toContain('hsl(var(--chart-1))');
    expect(everything).toContain('hsl(var(--popover))');
  });

  it('cycles the series palette and maps statuses to semantic colours', () => {
    expect(seriesColor(5)).toBe(seriesColor(0));
    expect(statusColor('Submitted')).toBe(chartColor.success);
    expect(statusColor('Partial')).toBe(chartColor.warning);
    expect(statusColor('terminated')).toBe(chartColor.negative);
    expect(statusColor('other')).toBe(chartColor.axis);
  });
});
