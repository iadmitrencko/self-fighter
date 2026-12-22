import type { Foe } from '../../../domain/kozak/foes';
import type { Look } from '../../../domain/kozak/ranks';

// The parts of the scene by the names `make portraits` gives them (e2e/portraits.mjs).
const FILES = import.meta.glob<string>('./versus/*.webp', { eager: true, import: 'default' });

function file(name: string): string {
  const url = FILES[`./versus/${name}.webp`];

  if (url === undefined) {
    throw new Error(`versus/${name}.webp is missing: make portraits draws it.`);
  }

  return url;
}

// A figure is about half as wide as the scene: half the window on a phone, half of 48rem over the
// briefing of a tablet, and near two fifths of the window in the tall scene beside it.
const FIGURE_SIZES = '(min-width: 64rem) 38vw, (min-width: 48rem) 24rem, 50vw';

function Fighter({ name, side }: { name: Look | Foe; side: 'hero' | 'foe' }) {
  return (
    <img
      className={`k-versus__fighter k-versus__fighter--${side}`}
      src={file(`${name}-760`)}
      srcSet={`${file(`${name}-380`)} 380w, ${file(`${name}-760`)} 760w`}
      sizes={FIGURE_SIZES}
      width="760"
      height="1000"
      alt=""
    />
  );
}

/**
 * §24.6: the head and shoulders of a foe, cut from his figure in the scene (make portraits), for the
 * list of the foes every rank brings. A foe not met yet is the same picture gone dark (kozak.css).
 */
export function FoePortrait({ foe }: { foe: Foe }) {
  return (
    <img
      className="k-foe__portrait"
      src={file(`${foe}-head-160`)}
      srcSet={`${file(`${foe}-head-160`)} 160w, ${file(`${foe}-head-320`)} 320w`}
      sizes="7rem"
      width="160"
      height="160"
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
}

/**
 * §24.6: the scene of a fight of the player: the cossack as his rank dresses him, and a foe of the era
 * facing him, on the maidan of the Sich on a clear day. The Sich and the two are pictures of their own
 * laid over one another, every figure as tall from its eyes to its soles; kozak.css stands them on the
 * ground. Over the briefing of a phone or a tablet the Sich is the wide picture, 48rem wide at most;
 * beside it, from 64rem of a window, the tall one fills its column, near half the window. A screen
 * reader hears it as one picture.
 */
export function VersusScene({ look, foe, label }: { look: Look; foe: Foe; label: string }) {
  return (
    <div className="k-versus__art" role="img" aria-label={label}>
      <picture>
        <source media="(min-width: 64rem)" srcSet={`${file('sich-tall-360')} 360w, ${file('sich-tall-720')} 720w`} sizes="45vw" width="720" height="900" />
        <img
          className="k-versus__sich"
          src={file('sich-wide-1280')}
          srcSet={`${file('sich-wide-640')} 640w, ${file('sich-wide-1280')} 1280w`}
          sizes="(min-width: 48rem) 48rem, 100vw"
          width="1280"
          height="853"
          alt=""
        />
      </picture>
      <Fighter name={look} side="hero" />
      <Fighter name={foe} side="foe" />
    </div>
  );
}
