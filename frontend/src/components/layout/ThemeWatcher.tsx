'use client';

import { useEffect } from 'react';
import { watchTheme } from '@/lib/theme';

export function ThemeWatcher() {
  useEffect(watchTheme, []);
  return null;
}
