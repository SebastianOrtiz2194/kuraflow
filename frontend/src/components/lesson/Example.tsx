import React from 'react';
import { ListenButton } from '@/components/ui/ListenButton';
import type { ExampleBody } from '@/lib/types';

export function Example({ body, title }: { body: ExampleBody; title: string }) {
  return (
    <>
      <h2>{title}</h2>
      <div className="lesson-example">
        <p lang="ja" className="lesson-example-japanese">
          {body.reading ? <ruby>{body.japanese}<rt>{body.reading}</rt></ruby> : body.japanese}
        </p>
        <ListenButton text={body.japanese} lang="ja-JP" />
        <p>{body.english}</p>
        {body.notes && <p className="lesson-example-notes">{body.notes}</p>}
      </div>
    </>
  );
}
