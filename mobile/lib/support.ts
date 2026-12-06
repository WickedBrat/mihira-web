// How people reach Mihira support from inside the app. Same address as the website.
import { Linking } from 'react-native';

export const SUPPORT_EMAIL = 'help@getmihira.com';

/**
 * Opens a new email to support with the subject filled in. Returns false when the phone has no
 * mail app (the caller shows the address instead).
 */
export async function contactSupport(subject: string): Promise<boolean> {
  const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`;
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}
