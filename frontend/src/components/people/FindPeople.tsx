import React, { useEffect, useState } from 'react';
import { useUser } from '@/context/UserContext';
import { searchUsers } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';
import { Avatar } from './Avatar';
import { FollowButton } from './FollowButton';
import type { Following } from './useFollowing';
import './FindPeople.css';

/** Waits until you stop typing. */
const PAUSE = 300;

export function FindPeople({ following }: { following: Following }) {
  const { user } = useUser();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const { data, failed } = useLoad(query ? `people ${query}` : null, () => searchUsers(query));

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), PAUSE);
    return () => clearTimeout(timer);
  }, [text]);

  const people = data?.filter(person => person.id !== user?.id);
  return (
    <section className="find-people">
      <label htmlFor="find-people">Find people by name</label>
      <input id="find-people" type="search" autoComplete="off" value={text} onChange={event => setText(event.target.value)} />
      <div role="status">
        {failed && <p>The search didn’t work. Check your connection.</p>}
        {query && people?.length === 0 && <p>Nobody is called “{query}”.</p>}
      </div>
      {!!people?.length && (
        <ul aria-label="People">
          {people.map(({ id, displayName }) => (
            <li key={id}>
              <Avatar name={displayName} />
              <span className="person-name">{displayName}</span>
              <FollowButton id={id} name={displayName} following={following} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
