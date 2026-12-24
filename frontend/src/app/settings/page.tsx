'use client';

import React, { useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Segments } from '@/components/ui/Segments';
import { Switch } from '@/components/ui/Switch';
import { useToast } from '@/components/ui/Toast';
import { useUser } from '@/context/UserContext';
import { changeSettings, forgetSettings } from '@/lib/accountSettings';
import { chooseCourse, COURSES } from '@/lib/courses';
import { dailyGoal, notificationsAreOn, remindersAreOn, savePreference, soundsAreOn } from '@/lib/preferences';
import { NotificationsBlockedError, subscribeToPushNotifications, unsubscribeFromPushNotifications } from '@/lib/push';
import { sounds as player } from '@/lib/soundEffects';
import { chooseTheme, useTheme } from '@/lib/theme';
import { useChosenCourse } from '@/lib/useChosenCourse';
import { usePreference } from '@/lib/usePreference';
import './settings.css';

/** A lesson gives 19 XP on average. */
const GOALS = [
  { xp: 20, text: 'About 1 lesson' },
  { xp: 50, text: 'About 3 lessons' },
  { xp: 100, text: 'About 5 lessons' },
  { xp: 150, text: 'About 8 lessons' },
];

const THEMES = [
  { id: 'light', label: 'Light', icon: <Sun size={18} aria-hidden="true" /> },
  { id: 'dark', label: 'Dark', icon: <Moon size={18} aria-hidden="true" /> },
  { id: 'system', label: 'Auto', icon: <Monitor size={18} aria-hidden="true" /> },
] as const;

function NotificationSwitch() {
  const { showToast } = useToast();
  const isOn = usePreference(notificationsAreOn) ?? false;
  const [isBusy, setIsBusy] = useState(false);

  const change = async (turnOn: boolean) => {
    setIsBusy(true);
    try {
      await (turnOn ? subscribeToPushNotifications() : unsubscribeFromPushNotifications());
    } catch (error) {
      console.error(error);
      showToast({
        type: 'info',
        title: `Notifications are still ${turnOn ? 'off' : 'on'}`,
        description: error instanceof NotificationsBlockedError
          ? 'This browser blocks them. Allow notifications for this site and try again.'
          : 'Something went wrong. Try again in a moment.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <Switch
      label="Notifications"
      text="When you get a badge, and in the evening if your streak is about to end. Only in this browser."
      isOn={isOn}
      isBusy={isBusy}
      onChange={change}
    />
  );
}

export default function SettingsPage() {
  const { user, logout } = useUser();
  const { showToast } = useToast();
  const { choice: theme } = useTheme();
  const course = useChosenCourse();
  const goal = usePreference(dailyGoal);
  const sounds = usePreference(soundsAreOn) ?? true;
  const reminders = usePreference(remindersAreOn) ?? true;
  const [isResetting, setIsResetting] = useState(false);

  const change = async (changeHere: () => void) => {
    if (await changeSettings(changeHere)) return;
    showToast({ type: 'info', title: 'Saved only in this browser', description: 'It goes to your account the next time that you open KuraFlow with a connection.' });
  };

  const changeSounds = (turnOn: boolean) => {
    change(() => savePreference('sounds', String(turnOn)));
    if (turnOn) player.playCorrect();
  };

  const reset = () => {
    change(forgetSettings);
    setIsResetting(false);
  };

  const signOut = async () => {
    if (!(await logout())) {
      showToast({ type: 'info', title: 'You are still signed in', description: 'Check your connection and try again.' });
    }
  };

  return (
    <MainLayout>
      <div className="settings">
        <div>
          <h1>Settings</h1>
          <p className="settings-note">Every change is saved at once, and follows your account to other devices.</p>
        </div>

        <fieldset className="settings-group">
          <legend>I’m learning</legend>
          <div className="settings-choices is-courses">
            {Object.values(COURSES).map(({ code, name, character }) => (
              <label key={code} className="settings-choice">
                <input type="radio" name="course" className="sr-only" checked={course?.code === code} onChange={() => change(() => chooseCourse(code))} />
                <span aria-hidden="true" className="settings-character">{character}</span>
                <strong>{name}</strong>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="settings-group">
          <legend>Daily goal</legend>
          <div className="settings-choices is-goals">
            {GOALS.map(({ xp, text }) => (
              <label key={xp} className="settings-choice">
                <input type="radio" name="goal" className="sr-only" checked={goal === xp} onChange={() => change(() => savePreference('goal', String(xp)))} />
                <strong>{xp} XP</strong>
                <span>{text}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <section className="settings-group">
          <h2>Theme</h2>
          <Segments label="Theme" options={THEMES} value={theme} onChange={picked => change(() => chooseTheme(picked))} />
        </section>

        <section className="settings-group">
          <h2>Sounds and messages</h2>
          <div className="settings-card">
            <Switch label="Sounds" text="A short sound when you answer and when you finish a lesson." isOn={sounds} onChange={changeSounds} />
            <NotificationSwitch />
            <Switch
              label="Reminder emails"
              text="In the evening, if your streak is about to end."
              isOn={reminders}
              onChange={turnOn => change(() => savePreference('reminderEmails', String(turnOn)))}
            />
          </div>
        </section>

        <section className="settings-group">
          <h2>Account</h2>
          <div className="settings-card settings-account">
            <p>{user ? <>Signed in as <strong>{user.email}</strong></> : 'Signed in'}</p>
            <div>
              <Button variant="outline" size="lg" onClick={() => setIsResetting(true)}>Reset settings</Button>
              <Button variant="outline" size="lg" onClick={signOut}>Sign out</Button>
            </div>
          </div>
        </section>
      </div>

      {isResetting && (
        <Dialog
          title="Reset the settings?"
          onClose={() => setIsResetting(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setIsResetting(false)}>Cancel</Button>
              <Button onClick={reset}>Reset settings</Button>
            </>
          }
        >
          <p>You go back to Japanese, 50 XP a day, sounds and reminder emails on, and the theme of your device. Your XP, your streak and your lessons stay.</p>
        </Dialog>
      )}
    </MainLayout>
  );
}
