import type { Metadata } from 'next';
import Link from 'next/link';
import { Message } from '@/components/ui/Message';
import '@/components/ui/Button.css';

export const metadata: Metadata = { title: 'Nothing here' };

export default function NotFound() {
  return (
    <main id="content">
      <Message mood="thinking" title="There is nothing here" text="The address may have a mistake, or the page has moved.">
        <Link href="/dashboard" className="btn btn-primary btn-lg">Go to the dashboard</Link>
      </Message>
    </main>
  );
}
