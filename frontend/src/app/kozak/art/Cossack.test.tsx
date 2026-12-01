import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Look } from '../../../domain/kozak/ranks';
import { CossackFigure, ShadowDuel } from './Cossack';

const LOOKS: readonly Look[] = ['recruit', 'cossack', 'officer', 'general', 'hetman'];

describe('the portrait of the cossack', () => {
  // `make portraits` draws every look tall and wide, each in two widths.
  it.each(LOOKS)('shows the %s wide above the rank and tall beside it', (look) => {
    const { container } = render(<CossackFigure look={look} label="Козак на майдані Січі." />);
    const image = screen.getByRole('img', { name: 'Козак на майдані Січі.' });
    const source = container.querySelector('picture > source');

    expect(image.getAttribute('srcset')).toMatch(new RegExp(`/${look}-wide-640\\.webp 640w, \\S+/${look}-wide-1280\\.webp 1280w$`));
    expect(source?.getAttribute('media')).toBe('(min-width: 40rem)');
    expect(source?.getAttribute('srcset')).toMatch(new RegExp(`/${look}-360\\.webp 360w, \\S+/${look}-720\\.webp 720w$`));
  });

  // §24.6: `make portraits` draws the cossack of every look face to face with his shadow, tall and wide.
  it.each(LOOKS)('faces the %s with his shadow, wide over the briefing and tall beside it', (look) => {
    const { container } = render(<ShadowDuel look={look} label="Козак і його тінь." />);
    const image = screen.getByRole('img', { name: 'Козак і його тінь.' });
    const source = container.querySelector('picture > source');

    expect(image.getAttribute('srcset')).toMatch(new RegExp(`/${look}-duel-wide-640\\.webp 640w, \\S+/${look}-duel-wide-1280\\.webp 1280w$`));
    expect(source?.getAttribute('media')).toBe('(min-width: 64rem)');
    expect(source?.getAttribute('srcset')).toMatch(new RegExp(`/${look}-duel-360\\.webp 360w, \\S+/${look}-duel-720\\.webp 720w$`));
  });
});
