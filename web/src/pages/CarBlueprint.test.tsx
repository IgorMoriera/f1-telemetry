import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import CarBlueprint from './CarBlueprint';

const open = (url: string) => render(<MemoryRouter initialEntries={[url]}><CarBlueprint /></MemoryRouter>);
const pressed = (group: HTMLElement) => within(group).getAllByRole('button', { pressed: true }).map((b) => b.textContent);

describe('car blueprint page', () => {
  afterEach(cleanup);

  it('opens on 2026 against 2025', () => {
    open('/rules/car');
    expect(screen.getByText('Changed between 2025 and 2026')).toBeTruthy();
    expect(pressed(screen.getByRole('group', { name: 'Season' }))[0]).toContain('2026');
  });

  it('follows the season buttons', () => {
    open('/rules/car');
    fireEvent.click(within(screen.getByRole('group', { name: 'Season' })).getByRole('button', { name: /2027/ }));
    expect(screen.getByText('Changed between 2026 and 2027')).toBeTruthy();
    expect(screen.getAllByText('375 kW').length).toBeGreaterThan(0);
  });

  it('says so when no tracked figure changed', () => {
    open('/rules/car?y=2024');
    expect(screen.getByText(/None of the figures tracked here changed/)).toBeTruthy();
  });

  it('shows 2020 on its own', () => {
    open('/rules/car?y=2020');
    expect(screen.getByText('2020: the starting point')).toBeTruthy();
    expect(screen.queryByText(/Dashed outline/)).toBeNull();
  });

  it('lists the years in order when comparing backwards', () => {
    open('/rules/car?y=2021&c=2026');
    expect(screen.getByText('Changed between 2021 and 2026')).toBeTruthy();
  });

  it('opens source links safely', () => {
    open('/rules/car?y=2027');
    const links = screen.getAllByRole('link') as HTMLAnchorElement[];
    expect(links.length).toBeGreaterThan(0);
    for (const a of links) {
      expect(a.href).toMatch(/^https:\/\/www\.fia\.com\//);
      expect(a.rel).toBe('noopener noreferrer');
    }
  });
});
