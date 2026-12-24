'use client';

import React, { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Message } from '@/components/ui/Message';

/** When a page breaks. The rest of the app still works. */
export default function PageError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error('The page broke:', error), [error]);
  return (
    <main id="content">
      <Message mood="oops" title="This page broke" text="It’s our mistake, and your progress is safe. Try it again.">
        <Button size="lg" onClick={reset}>Try again</Button>
      </Message>
    </main>
  );
}
