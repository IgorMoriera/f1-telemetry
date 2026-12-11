import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Layout } from './Layout';

vi.mock('../data/api', () => ({ getCurrent: () => new Promise(() => {}) }));

function open(phone: boolean) {
  window.matchMedia = ((query: string) => ({ matches: phone, media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  render(<MemoryRouter><Layout /></MemoryRouter>);
}
const menu = () => screen.getByRole('navigation', { name: 'Main' });

describe('menu', () => {
  afterEach(cleanup);

  it('keeps every page, in named groups', () => {
    open(false);
    const hrefs = within(menu()).getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(new Set(hrefs).size).toBe(16);
    for (const name of ['Season', 'Explore', 'Rules', 'Tools']) expect(within(menu()).getByRole('group', { name })).toBeTruthy();
  });

  it('floats over a dimmed page on a phone and closes when the page behind is tapped', () => {
    open(true);
    expect(screen.queryByTestId('menu-backdrop')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    fireEvent.click(screen.getByTestId('menu-backdrop'));
    expect(screen.queryByTestId('menu-backdrop')).toBeNull();
  });

  it('closes on a phone after choosing a page, or with Escape', () => {
    open(true);
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    fireEvent.click(within(menu()).getByRole('link', { name: /News/ }));
    expect(screen.queryByTestId('menu-backdrop')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('menu-backdrop')).toBeNull();
  });

  it('does not dim anything on a wide screen', () => {
    open(false);
    expect(screen.queryByTestId('menu-backdrop')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Close menu' }));
    expect(screen.queryByTestId('menu-backdrop')).toBeNull();
  });
});
