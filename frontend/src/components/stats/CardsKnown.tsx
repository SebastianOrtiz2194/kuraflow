import React from 'react';
import Link from 'next/link';
import type { ReviewStats } from '@/lib/types';
import './CardsKnown.css';

/** How well the learner knows their cards: the longer a card stays away, the better they know it. */
export function CardsKnown({ stats }: { stats: ReviewStats }) {
  const { started, familiar, known, dueNow, dueWithinADay } = stats;
  const total = started + familiar + known;
  const stages = [
    { name: 'New to you', note: 'back within a week', count: started },
    { name: 'Getting there', note: 'back within three weeks', count: familiar },
    { name: 'Known well', note: 'away for longer', count: known },
  ];

  return (
    <section className="cards-known" aria-labelledby="cards-known-title">
      <div className="cards-known-heading">
        <h2 id="cards-known-title">Your flashcards</h2>
        {total > 0 && <p>{total.toLocaleString('en')} in total</p>}
      </div>
      {total === 0 ? (
        <p className="cards-known-empty">
          You have no cards yet. <Link href="/flashcards">Learn your first ones</Link>
        </p>
      ) : (
        <>
          <div aria-hidden="true" className="cards-known-bar">
            {stages.map(({ name, count }, i) => count > 0 && <span key={name} data-stage={i + 1} style={{ flexGrow: count }} />)}
          </div>
          <ul className="cards-known-stages">
            {stages.map(({ name, note, count }, i) => (
              <li key={name}>
                <span aria-hidden="true" data-stage={i + 1} />
                <strong>{count.toLocaleString('en')}</strong>
                <span>{name} <small>{note}</small></span>
              </li>
            ))}
          </ul>
          <p className="cards-known-due">
            {dueNow > 0 ? <Link href="/flashcards/review">{dueNow === 1 ? '1 card' : `${dueNow} cards`} to review now</Link> : 'Nothing to review now'}
            {dueWithinADay > 0 && `, and ${dueWithinADay} more within a day`}
          </p>
        </>
      )}
    </section>
  );
}
