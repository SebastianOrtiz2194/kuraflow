import { subscribeBrowser, unsubscribeBrowser } from './api';
import { readPreference, savePreference } from './preferences';
import { fetchAccount } from './queries';

export function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/** The person or the browser said no to notifications. */
export class NotificationsBlockedError extends Error {}

export async function subscribeToPushNotifications() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error('Push notifications are not supported by the browser.');
  }

  // Some browsers only ask right after the click, so this comes first.
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new NotificationsBlockedError('Notifications are blocked.');
  }

  const owner = await fetchAccount();
  const registration = await navigator.serviceWorker.ready;
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  
  if (!vapidPublicKey) {
    throw new Error('VAPID public key is not configured.');
  }

  const convertedVapidKey = urlBase64ToUint8Array(vapidPublicKey);

  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: convertedVapidKey
    });
  }

  const p256dh = subscription.getKey('p256dh');
  const auth = subscription.getKey('auth');

  if (!p256dh || !auth) {
    throw new Error('Invalid subscription keys');
  }

  await subscribeBrowser({
    endpoint: subscription.endpoint,
    p256dh: btoa(String.fromCharCode(...new Uint8Array(p256dh))),
    auth: btoa(String.fromCharCode(...new Uint8Array(auth))),
  });
  savePreference('notifications', owner.id);
}

async function currentSubscription() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return registration?.pushManager.getSubscription();
}

/** Stops notifications in this browser. It works offline too: they are off as soon as the browser forgets the subscription. */
export async function unsubscribeFromPushNotifications() {
  const subscription = await currentSubscription();
  await subscription?.unsubscribe();
  savePreference('notifications', null);
  if (!subscription) return;

  await unsubscribeBrowser(subscription.endpoint).catch(error => console.error('The server could not be told that notifications are off:', error));
}

/** On a shared browser, nobody gets the notifications of the person before. */
export async function stopNotificationsOfOthers(userId: string) {
  const owner = readPreference('notifications');
  if (owner !== null && owner !== userId) await unsubscribeFromPushNotifications();
}
