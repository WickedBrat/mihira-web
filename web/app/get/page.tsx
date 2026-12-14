import type { Metadata } from 'next';
import Image from 'next/image';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { WaitlistInlineForm } from '@/components/waitlist-inline-form';
import { AppStoreLink } from '@/components/app-store-link';
import { getAppStoreUrl } from '@/lib/app-store-link';

// Link-in-bio target (Instagram etc.). iPhone/iPad visitors go straight to the
// App Store; Android and desktop visitors get a small page, because there is no
// Play Store listing yet.
//
// UTM parameters become the App Store campaign token, so
// /get?utm_source=ig&utm_campaign=bio lands on the store with ct=ig-bio.
const GOOGLE_PLAY_URL = process.env.NEXT_PUBLIC_GOOGLE_PLAY_URL;

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Get the app',
  description: 'Download Mihira on the App Store. Scripture-grounded guidance and sacred timing.',
  alternates: { canonical: 'https://www.getmihira.com/get' },
  openGraph: {
    title: 'Get Mihira',
    description: 'Scripture-grounded guidance and sacred timing, on iPhone.',
    url: 'https://www.getmihira.com/get',
  },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function GetAppPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const utm = { source: first(params.utm_source), campaign: first(params.utm_campaign) };
  const ua = (await headers()).get('user-agent') ?? '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);

  if (isIOS) redirect(getAppStoreUrl('get', { utm }));
  if (isAndroid && GOOGLE_PLAY_URL) redirect(GOOGLE_PLAY_URL);

  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#0F0C08] px-6 py-16 text-center">
      <Image src="/icon-192.png" alt="" width={72} height={72} className="rounded-[18px]" priority />
      <h1 className="mt-6 font-serif text-[2rem] leading-[1.15] text-[#F7F1E3]">Mihira</h1>
      <p className="mt-3 max-w-[320px] text-[16px] leading-[1.6] text-[#F2EAD9]/65">
        Scripture-grounded guidance and sacred timing for the decisions that matter.
      </p>

      {isAndroid ? (
        <section className="mt-10 w-full max-w-[360px]">
          <p className="text-[15px] leading-[1.6] text-[#F2EAD9]/80">
            Mihira is on iPhone today. The Android app is on its way. Leave your email and we&apos;ll
            tell you the day it lands.
          </p>
          <div className="mt-6">
            <WaitlistInlineForm source="instagram-get" align="center" />
          </div>
          <AppStoreLink
            placement="get-android"
            className="mt-8 inline-block text-[14px] text-[#F2EAD9]/50 underline underline-offset-4"
          >
            Have an iPhone too? Open the App Store
          </AppStoreLink>
        </section>
      ) : (
        <section className="mt-10 flex flex-col items-center gap-8">
          <AppStoreLink placement="get" aria-label="Download Mihira on the App Store">
            <Image src="/store-badges/app-store.svg" alt="Download on the App Store" width={180} height={60} />
          </AppStoreLink>
          <div className="w-full max-w-[360px] border-t border-[#F2EAD9]/[0.08] pt-8">
            <p className="text-[14px] leading-[1.6] text-[#F2EAD9]/60">
              On Android? Join the waitlist and we&apos;ll email you at launch.
            </p>
            <div className="mt-4">
              <WaitlistInlineForm source="instagram-get" align="center" />
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
