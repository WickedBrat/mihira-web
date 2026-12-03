import AsyncStorage from '@react-native-async-storage/async-storage';
import { answerCheckIn, commitPractice, loadPractice, pendingCheckIn } from '@/lib/gurukulProgress';

describe('Gurukul practice check-in', () => {
  beforeEach(async () => { await AsyncStorage.clear(); });

  it('asks about a chosen practice in a different lesson, once', async () => {
    await commitPractice('leadership-1', 'Meet the standard first.');
    expect(await pendingCheckIn('leadership-1')).toBeNull();
    expect((await pendingCheckIn('leadership-2'))?.carry).toBe('Meet the standard first.');

    await answerCheckIn('partly');
    expect(await pendingCheckIn('leadership-2')).toBeNull();
    expect((await loadPractice())?.outcome).toBe('partly');
  });

  it('a newer practice replaces the older one', async () => {
    await commitPractice('leadership-1', 'First.');
    await answerCheckIn('did');
    await commitPractice('leadership-2', 'Second.');
    expect((await pendingCheckIn('leadership-3'))?.carry).toBe('Second.');
  });
});
