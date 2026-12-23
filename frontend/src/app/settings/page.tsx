'use client';

import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/Toast';
import { useUser } from '@/context/UserContext';
import { getLanguages } from '@/lib/api';
import { courseCharacter } from '@/lib/courses';
import { subscribeToPushNotifications, unsubscribeFromPushNotifications } from '@/lib/push';
import { chooseTheme, ThemeChoice, useTheme } from '@/lib/theme';
import { LanguageResponse } from '@/lib/types';
import './settings.css';

interface XPGoalOption {
  value: number;
  label: string;
  desc: string;
}

const GOAL_OPTIONS: XPGoalOption[] = [
  { value: 20, label: '20 XP / day', desc: 'Casual (approx. 5 mins/day)' },
  { value: 50, label: '50 XP / day', desc: 'Regular (approx. 15 mins/day)' },
  { value: 100, label: '100 XP / day', desc: 'Serious (approx. 30 mins/day)' },
  { value: 150, label: '150 XP / day', desc: 'Intense (approx. 45+ mins/day)' },
];

const FALLBACK_LANGUAGES = [
  { id: 'ja', name: 'Japanese', code: 'ja' },
  { id: 'en', name: 'English', code: 'en' },
];

export default function SettingsPage() {
  const { logout } = useUser();
  const { showToast } = useToast();

  const [dailyXpGoal, setDailyXpGoal] = useState<number>(50);
  const [streakReminders, setStreakReminders] = useState<boolean>(true);
  const [pushEnabled, setPushEnabled] = useState<boolean>(false);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('Japanese (JLPT)');
  const { choice: theme } = useTheme();
  const [soundEffects, setSoundEffects] = useState<boolean>(true);
  
  const [languages, setLanguages] = useState<LanguageResponse[]>([]);
  const [isLoadingLanguages, setIsLoadingLanguages] = useState(false);

  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);
  const [isLangModalOpen, setIsLangModalOpen] = useState(false);
  const [isSubscribingPush, setIsSubscribingPush] = useState(false);

  const [tempGoal, setTempGoal] = useState<number>(50);
  const [tempStreak, setTempStreak] = useState<boolean>(true);
  const [tempPush, setTempPush] = useState<boolean>(false);
  const [tempLang, setTempLang] = useState<string>('Japanese (JLPT)');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const savedGoal = localStorage.getItem('kuraflow_daily_xp_goal');
    if (savedGoal) {
      setDailyXpGoal(parseInt(savedGoal, 10));
    }

    const savedStreak = localStorage.getItem('kuraflow_streak_reminders');
    if (savedStreak !== null) {
      setStreakReminders(savedStreak === 'true');
    }
    const savedPush = localStorage.getItem('kuraflow_push_enabled');
    if (savedPush !== null) {
      setPushEnabled(savedPush === 'true');
    }

    const savedLang = localStorage.getItem('kuraflow_learning_language');
    if (savedLang) {
      setSelectedLanguage(savedLang);
    }

    const savedAudio = localStorage.getItem('kuraflow_sound_effects');
    if (savedAudio !== null) {
      setSoundEffects(savedAudio === 'true');
    }
  }, []);

  useEffect(() => {
    if (!isLangModalOpen) return;
    async function loadLangs() {
      setIsLoadingLanguages(true);
      try {
        const data = await getLanguages();
        setLanguages(data);
      } catch (err) {
        console.error('Failed to load languages:', err);
      } finally {
        setIsLoadingLanguages(false);
      }
    }
    loadLangs();
  }, [isLangModalOpen]);

  const handleThemeChange = (choice: ThemeChoice) => {
    chooseTheme(choice);
    showToast({
      title: 'Theme Updated',
      description: choice === 'system' ? 'The theme now follows your device.' : `Switched to ${choice} mode.`,
      type: 'info',
    });
  };

  const handleToggleSound = () => {
    const nextState = !soundEffects;
    setSoundEffects(nextState);
    localStorage.setItem('kuraflow_sound_effects', String(nextState));
    showToast({
      title: 'Sound Settings Saved',
      description: `Sound effects are now ${nextState ? 'enabled' : 'disabled'}`,
      type: 'info',
    });
  };

  const handleSaveGoal = () => {
    setDailyXpGoal(tempGoal);
    localStorage.setItem('kuraflow_daily_xp_goal', tempGoal.toString());
    setIsGoalModalOpen(false);
    showToast({
      title: 'Daily Goal Updated!',
      description: `Target set to ${tempGoal} XP per day.`,
      type: 'success',
    });
  };

  const handleTogglePush = async () => {
    const enable = !tempPush;
    setIsSubscribingPush(true);
    try {
      await (enable ? subscribeToPushNotifications() : unsubscribeFromPushNotifications());
      setTempPush(enable);
      setPushEnabled(enable);
      localStorage.setItem('kuraflow_push_enabled', String(enable));
      showToast(enable
        ? { title: 'Push Notifications Enabled', description: 'You will receive streak and learning reminders.', type: 'success' }
        : { title: 'Push Notifications Stopped', description: 'This browser will not show reminders.', type: 'info' });
    } catch (err: unknown) {
      console.error(err);
      showToast({
        title: enable ? 'Push Subscription Failed' : "Couldn't stop notifications",
        description: err instanceof Error ? err.message : 'Permission denied or unsupported.',
        type: 'info',
      });
    } finally {
      setIsSubscribingPush(false);
    }
  };

  const handleSaveNotifications = () => {
    setStreakReminders(tempStreak);
    setPushEnabled(tempPush);
    localStorage.setItem('kuraflow_streak_reminders', String(tempStreak));
    localStorage.setItem('kuraflow_push_enabled', String(tempPush));
    setIsNotifModalOpen(false);
    showToast({
      title: 'Notification Settings Saved',
      description: 'Your preferences have been updated.',
      type: 'success',
    });
  };

  const handleSaveLanguage = () => {
    setSelectedLanguage(tempLang);
    localStorage.setItem('kuraflow_learning_language', tempLang);
    setIsLangModalOpen(false);
    showToast({
      title: 'Language Updated',
      description: `Learning focus set to ${tempLang}.`,
      type: 'success',
    });
  };

  const handleLogout = async () => {
    const signedOut = await logout();
    showToast(signedOut
      ? { title: 'Logged Out', description: 'You have been signed out successfully.', type: 'info' }
      : { title: "Couldn't log out", description: 'Check your connection and try again.', type: 'info' });
  };

  const handleResetSettings = () => {
    if (confirm('Are you sure you want to reset your local preferences to defaults?')) {
      localStorage.removeItem('kuraflow_daily_xp_goal');
      localStorage.removeItem('kuraflow_streak_reminders');
      localStorage.removeItem('kuraflow_push_enabled');
      localStorage.removeItem('kuraflow_learning_language');
      localStorage.removeItem('kuraflow_sound_effects');
      setDailyXpGoal(50);
      setStreakReminders(true);
      setPushEnabled(false);
      setSelectedLanguage('Japanese (JLPT)');
      setSoundEffects(true);
      showToast({
        title: 'Settings Reset',
        description: 'Preferences restored to defaults.',
        type: 'info',
      });
    }
  };

  return (
    <MainLayout>
      <div className="settings-page">
        <header className="settings-header">
          <h1>Settings</h1>
          <p className="settings-subtitle">Manage your account preferences, notifications, and learning goals.</p>
        </header>

        <div className="settings-section">
          <div className="setting-item">
            <div className="setting-item-info">
              <span className="setting-icon">🎯</span>
              <div>
                <h3>Daily XP Goal</h3>
                <p>{dailyXpGoal} XP per day</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setTempGoal(dailyXpGoal);
                setIsGoalModalOpen(true);
              }}
            >
              Edit
            </Button>
          </div>

          <div className="setting-item">
            <div className="setting-item-info">
              <span className="setting-icon">🔔</span>
              <div>
                <h3>Notifications</h3>
                <p>
                  {streakReminders ? 'Streak reminders enabled' : 'Reminders disabled'}
                  {pushEnabled ? ' • Push active' : ''}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setTempStreak(streakReminders);
                setTempPush(pushEnabled);
                setIsNotifModalOpen(true);
              }}
            >
              Configure
            </Button>
          </div>

          <div className="setting-item">
            <div className="setting-item-info">
              <span className="setting-icon">🌐</span>
              <div>
                <h3>Learning Language</h3>
                <p>{selectedLanguage}</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setTempLang(selectedLanguage);
                setIsLangModalOpen(true);
              }}
            >
              Change
            </Button>
          </div>

          <div className="setting-item">
            <div className="setting-item-info">
              <span className="setting-icon">🎨</span>
              <div>
                <h3>Appearance & Theme</h3>
                <p>Customize interface theme (Light / Dark / System)</p>
              </div>
            </div>
            <div className="theme-toggle-group">
              <button
                className={`theme-btn ${theme === 'light' ? 'active' : ''}`}
                aria-pressed={theme === 'light'}
                onClick={() => handleThemeChange('light')}
                title="Light Theme"
              >
                ☀️ Light
              </button>
              <button
                className={`theme-btn ${theme === 'dark' ? 'active' : ''}`}
                aria-pressed={theme === 'dark'}
                onClick={() => handleThemeChange('dark')}
                title="Dark Theme"
              >
                🌙 Dark
              </button>
              <button
                className={`theme-btn ${theme === 'system' ? 'active' : ''}`}
                aria-pressed={theme === 'system'}
                onClick={() => handleThemeChange('system')}
                title="System Preference"
              >
                💻 Auto
              </button>
            </div>
          </div>

          <div className="setting-item">
            <div className="setting-item-info">
              <span className="setting-icon">🔊</span>
              <div>
                <h3>Sound Effects</h3>
                <p>Audio cues for quiz feedback and lesson completion</p>
              </div>
            </div>
            <Button
              variant={soundEffects ? 'primary' : 'outline'}
              size="sm"
              onClick={handleToggleSound}
            >
              {soundEffects ? 'Enabled 🔊' : 'Muted 🔇'}
            </Button>
          </div>

          <div className="setting-item danger-zone">
            <div className="setting-item-info">
              <span className="setting-icon">🚪</span>
              <div>
                <h3>Account & Session</h3>
                <p>Sign out or restore default local preferences</p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Button variant="outline" size="sm" onClick={handleResetSettings}>
                Reset
              </Button>
              <Button variant="danger" size="sm" onClick={handleLogout}>
                Sign Out
              </Button>
            </div>
          </div>
        </div>

        {isGoalModalOpen && (
          <Dialog
            title="Set your daily goal"
            onClose={() => setIsGoalModalOpen(false)}
            footer={
              <>
                <Button variant="ghost" onClick={() => setIsGoalModalOpen(false)}>Cancel</Button>
                <Button onClick={handleSaveGoal}>Save goal</Button>
              </>
            }
          >
            <fieldset className="option-list">
              <legend className="option-legend">How much do you want to study each day?</legend>
              {GOAL_OPTIONS.map((option) => (
                <label key={option.value} className="option">
                  <input
                    type="radio"
                    name="daily-goal"
                    checked={tempGoal === option.value}
                    onChange={() => setTempGoal(option.value)}
                  />
                  <span>
                    <span className="option-label">{option.label}</span>
                    <span className="option-desc">{option.desc}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          </Dialog>
        )}

        {isNotifModalOpen && (
          <Dialog
            title="Notifications"
            onClose={() => setIsNotifModalOpen(false)}
            footer={
              <>
                <Button variant="ghost" onClick={() => setIsNotifModalOpen(false)}>Cancel</Button>
                <Button onClick={handleSaveNotifications}>Save preferences</Button>
              </>
            }
          >
            <label className="config-item">
              <span>
                <span className="config-title">Streak reminders</span>
                <span className="config-desc">Get a reminder before your streak ends at midnight</span>
              </span>
              <input
                type="checkbox"
                className="custom-toggle"
                checked={tempStreak}
                onChange={(e) => setTempStreak(e.target.checked)}
              />
            </label>
            <div className="config-item">
              <div>
                <span className="config-title">Browser notifications</span>
                <span className="config-desc">Get a message when you earn a badge</span>
              </div>
              <Button
                variant={tempPush ? 'secondary' : 'outline'}
                size="sm"
                isLoading={isSubscribingPush}
                onClick={handleTogglePush}
              >
                {tempPush ? 'Turn off' : 'Turn on'}
              </Button>
            </div>
          </Dialog>
        )}

        {isLangModalOpen && (
          <Dialog
            title="Learning language"
            onClose={() => setIsLangModalOpen(false)}
            footer={
              <>
                <Button variant="ghost" onClick={() => setIsLangModalOpen(false)}>Cancel</Button>
                <Button onClick={handleSaveLanguage}>Set language</Button>
              </>
            }
          >
            {isLoadingLanguages ? (
              <p role="status">Loading languages...</p>
            ) : (
              <fieldset className="option-list">
                <legend className="option-legend">Which language do you want to learn?</legend>
                {(languages.length > 0 ? languages : FALLBACK_LANGUAGES).map((lang) => {
                  const displayTitle = `${lang.name} (${lang.code.toUpperCase()})`;
                  return (
                    <label key={lang.id} className="option">
                      <input
                        type="radio"
                        name="learning-language"
                        checked={tempLang.toLowerCase().includes(lang.name.toLowerCase())}
                        onChange={() => setTempLang(displayTitle)}
                      />
                      <span className="option-mark" aria-hidden="true">{courseCharacter(lang.code)}</span>
                      <span className="option-label">{displayTitle}</span>
                    </label>
                  );
                })}
              </fieldset>
            )}
          </Dialog>
        )}
      </div>
    </MainLayout>
  );
}

