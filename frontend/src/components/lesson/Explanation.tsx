import React from 'react';
import { WritingTile } from '@/components/route/WritingTile';
import { courseOfSign } from '@/lib/courses';
import type { ExplanationBody } from '@/lib/types';

export function Explanation({ body, title, sign }: { body: ExplanationBody; title: string; sign: string }) {
  return (
    <>
      <div className="explanation-title">
        <h2>{title}</h2>
        <WritingTile text={sign} course={courseOfSign(sign)} className="explanation-tile" />
      </div>
      {/* Our own lessons, from the content service */}
      <div className="lesson-text" dangerouslySetInnerHTML={{ __html: body.html }} />
      {!!body.tips?.length && (
        <aside className="lesson-tips" aria-labelledby="tips">
          <h3 id="tips">Tips</h3>
          <ul>
            {body.tips.map(tip => <li key={tip}>{tip}</li>)}
          </ul>
        </aside>
      )}
    </>
  );
}
