import React, { useLayoutEffect, useRef, useState } from 'react';
import type { Course } from '@/lib/courses';
import { ferryTrack, trainTrack } from '@/lib/phoneTrack';
import './Route.css';

interface Size {
  width: number;
  mark: number;
  end: number;
}

function Track({ vehicle, width, mark, end }: Size & { vehicle: Course['vehicle'] }) {
  const frame = { width, height: end + 4, viewBox: `0 0 ${width} ${end + 4}` };
  if (vehicle === 'train') {
    const { done, ahead } = trainTrack(width, mark, end);
    return (
      <svg aria-hidden="true" className="phone-route-track" {...frame}>
        <path d={ahead.sleepers} fill="var(--color-sleeper-far)" />
        <path d={ahead.rails} fill="none" stroke="var(--color-rail-far)" strokeWidth="2.4" />
        <path d={done.edges} fill="var(--color-sleeper-shade)" />
        <path d={done.sleepers} fill="var(--color-sleeper)" />
        <path d={done.rails} fill="none" stroke="var(--color-rail)" strokeWidth="2.3" strokeLinejoin="round" />
      </svg>
    );
  }
  const { wake, buoys } = ferryTrack(width, mark, end);
  return (
    <svg aria-hidden="true" className="phone-route-track" {...frame}>
      <path d={wake} fill="none" stroke="var(--color-foam)" strokeWidth="9" strokeLinejoin="round" opacity=".9" />
      <path d={wake} fill="none" stroke="var(--color-rail)" strokeWidth="3.4" strokeLinejoin="round" />
      {buoys.map(({ x, y }) => (
        <circle key={y} cx={x} cy={y} r="3.6" fill="var(--color-buoy)" stroke="var(--color-buoy-line)" strokeWidth="1.8" />
      ))}
    </svg>
  );
}

interface PhoneRouteProps {
  course: Course;
  title: React.ReactNode;
  children: React.ReactNode;
}

/**
 * The line passes under the train, turns and runs beside `children`. It finds two marks inside them:
 * `data-route="here"`, where the learner is, and `data-route="end"`, where the line stops.
 */
export function PhoneRoute({ course, title, children }: PhoneRouteProps) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size | null>(null);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => {
      const { top, width } = element.getBoundingClientRect();
      const find = (name: string) => element.querySelector(`[data-route="${name}"]`)?.getBoundingClientRect();
      const here = find('here');
      const last = find('end');
      if (!here || !last) return;
      const next = { width, mark: here.top + here.height / 2 - top, end: last.bottom - top };
      setSize(before =>
        before && before.width === next.width && before.mark === next.mark && before.end === next.end ? before : next
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  });

  return (
    <div ref={box} className={`phone-route in-${course.place}`}>
      <header className="phone-route-header">
        <div aria-hidden="true" className="phone-route-scene" />
        {size && <Track vehicle={course.vehicle} {...size} />}
        <div aria-hidden="true" className="phone-route-vehicle" />
        {title}
      </header>
      <div className="phone-route-list">{children}</div>
    </div>
  );
}
