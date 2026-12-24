import { saveSettings } from './api';
import { chooseCourse, chosenCourse } from './courses';
import { dailyGoal, readPreference, remindersAreOn, savePreference, soundsAreOn } from './preferences';
import { chooseTheme, readChoice } from './theme';
import type { AccountSettings } from './types';

/**
 * The settings live in the account. This browser keeps a copy, so the pages can use them at once and also offline.
 * `owner` is the person that the copy belongs to, and `unsaved` says that the account doesn't have the last change.
 */
let changes = 0;
let saves = 0;
let lastSave: Promise<boolean> = Promise.resolve(true);

/** Take it before asking for the account: it tells if a setting changed, or was saved, while the answer was on its way. */
export const settingsVersion = () => changes + saves;

function copyHere(): AccountSettings {
  return {
    course: chosenCourse().code,
    dailyGoal: dailyGoal(),
    sounds: soundsAreOn(),
    theme: readChoice(),
    reminderEmails: remindersAreOn(),
  };
}

function adopt(account: AccountSettings) {
  const here = copyHere();
  if (account.course !== here.course) chooseCourse(account.course);
  if (account.dailyGoal !== here.dailyGoal) savePreference('goal', String(account.dailyGoal));
  if (account.sounds !== here.sounds) savePreference('sounds', String(account.sounds));
  if (account.theme !== here.theme) chooseTheme(account.theme);
  if (account.reminderEmails !== here.reminderEmails) savePreference('reminderEmails', String(account.reminderEmails));
}

/** Back to how KuraFlow starts. */
export function forgetSettings() {
  savePreference('course', null);
  savePreference('goal', null);
  savePreference('sounds', null);
  savePreference('reminderEmails', null);
  chooseTheme('system');
}

/** One after the other, so the last change is the one that stays. */
function save(): Promise<boolean> {
  lastSave = lastSave.then(async () => {
    const version = changes;
    const isSaved = await saveSettings(copyHere()).then(() => true, () => false);
    if (isSaved) saves++;
    if (isSaved && version === changes) savePreference('unsaved', null);
    return isSaved;
  });
  return lastSave;
}

/** Changes the settings here at once and then in the account. Says if the account has them. */
export function changeSettings(change: () => void): Promise<boolean> {
  change();
  changes++;
  savePreference('unsaved', 'true');
  return save();
}

/** Brings the copy and the account together when the app opens or somebody signs in. */
export async function syncSettings(userId: string, account: AccountSettings | null | undefined, version: number) {
  if (account === undefined || version !== settingsVersion()) return;
  const owner = readPreference('owner');
  const isOthers = owner !== null && owner !== userId;
  if (isOthers) {
    forgetSettings();
    savePreference('unsaved', null);
  }
  savePreference('owner', userId);

  if (account && !readPreference('unsaved')) adopt(account);
  else await save();
}
