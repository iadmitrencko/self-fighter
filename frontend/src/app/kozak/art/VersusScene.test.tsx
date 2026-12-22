import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FOES } from '../../../domain/kozak/foes';
import type { Look } from '../../../domain/kozak/ranks';
import { VersusScene } from './VersusScene';

const LOOKS: readonly Look[] = ['recruit', 'cossack', 'officer', 'general', 'hetman'];

// The figures of a scene: the cossack and the foe, each in its two widths.
function fighters() {
  return [...document.querySelectorAll('.k-versus__fighter')].map((figure) => figure.getAttribute('srcset'));
}

describe('the scene of a fight', () => {
  // §24.6: `make portraits` draws the Sich of a clear day, wide over the briefing and tall beside it,
  // and every cossack apart from it, so any look may face any foe.
  it.each(LOOKS)('stands the %s on the maidan of the Sich', (look) => {
    const { container } = render(<VersusScene look={look} foe="janissary" label="Козак навпроти яничара." />);
    const scene = screen.getByRole('img', { name: 'Козак навпроти яничара.' });
    const source = container.querySelector('picture > source');

    expect(scene.querySelector('.k-versus__sich')?.getAttribute('srcset')).toMatch(/\/sich-wide-640\.webp 640w, \S+\/sich-wide-1280\.webp 1280w$/);
    expect(source?.getAttribute('media')).toBe('(min-width: 64rem)');
    expect(source?.getAttribute('srcset')).toMatch(/\/sich-tall-360\.webp 360w, \S+\/sich-tall-720\.webp 720w$/);
    expect(fighters()[0]).toMatch(new RegExp(`/${look}-380\\.webp 380w, \\S+/${look}-760\\.webp 760w$`));
  });

  // §24.6: every foe of the era has his figure, read as part of the one picture of the scene.
  it.each(FOES)('faces the cossack with the %s', (foe) => {
    render(<VersusScene look="cossack" foe={foe} label="Козак навпроти суперника." />);

    expect(fighters()[1]).toMatch(new RegExp(`/${foe}-380\\.webp 380w, \\S+/${foe}-760\\.webp 760w$`));
    expect([...document.querySelectorAll('.k-versus__art img')].map((image) => image.getAttribute('alt'))).toEqual(['', '', '']);
  });
});
