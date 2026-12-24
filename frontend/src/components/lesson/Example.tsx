import React from 'react';
import { AudioPlayer } from '@/components/ui/AudioPlayer';
import { FuriganaText } from '@/components/ui/FuriganaText';
import type { ExampleBody } from '@/lib/types';

export function Example({ body, title }: { body: ExampleBody; title: string }) {
  return (
    <>
      <h2>{title}</h2>
      <div className="lesson-example">
        <p lang="ja">
          <FuriganaText text={body.japanese} reading={body.reading} pitchAccent={body.pitch_accent} size="xl" />
        </p>
        <AudioPlayer src={body.audio_url} text={body.japanese} lang="ja-JP" compact />
        <p>{body.english}</p>
        {body.notes && <p className="lesson-example-notes">{body.notes}</p>}
      </div>
    </>
  );
}
