import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — Pop Quiz",
  description:
    "Pop Quiz Party privacy policy: what the app stores on your device, which analytics we use, and your choices. We don't show ads or sell your data.",
  alternates: { canonical: "https://popquizparty.com/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-3xl px-6 py-16">
        <Link href="/" className="text-xs text-white/40 hover:text-white/70 transition-colors mb-10 inline-block">
          ← Back to Pop Quiz
        </Link>

        <h1 className="text-3xl font-extrabold tracking-tight mb-2">Privacy Policy</h1>
        <p className="text-sm text-white/40 mb-10">Effective date: November 8, 2026</p>

        <div className="prose prose-invert prose-sm max-w-none space-y-8 text-white/80 leading-relaxed">

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">The short version</h2>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Your player profiles, photos, and game history stay on your device (and in your own iCloud account, if you use iCloud).</li>
              <li>We use two analytics services, TelemetryDeck and Microsoft Clarity, to understand how the app is used and to fix problems. They don&apos;t receive your name, email, or photos.</li>
              <li>We don&apos;t show ads, we don&apos;t sell your data, and we don&apos;t track you across other companies&apos; apps or websites.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">1. Information stored on your device</h2>
            <p>
              The app stores the following on your device so the game works:
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-2">
              <li><strong className="text-white">Player profiles</strong> you create: names, colors, and optional profile photos (a selfie or a photo you choose).</li>
              <li><strong className="text-white">Game progress:</strong> XP, level, coins, unlocked categories, wins and games played per player, daily trivia streaks, favorite songs, saved artists, and favorite genres.</li>
              <li><strong className="text-white">Party photos:</strong> group photos taken at the end of a multiplayer game. The app keeps your most recent 12 on your device so you can view them in the gallery.</li>
              <li><strong className="text-white">Settings</strong>, such as whether automatic group photos and daily reminders are on.</li>
            </ul>
            <p className="mt-3">
              This information is not sent to us. You can delete players (Edit players → swipe to delete), delete party photos (in the gallery), or remove everything by deleting the app.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">2. iCloud (Apple)</h2>
            <p>
              If you&apos;re signed in to iCloud, the app uses iCloud Key-Value Storage to keep your progress in sync across your devices. This includes game progress and player names, colors, XP, and win counts. <strong className="text-white">Profile photos and party photos are not synced.</strong> This data is stored in your own iCloud account under <a href="https://www.apple.com/legal/privacy/" target="_blank" rel="noopener noreferrer" className="text-accent-pink hover:opacity-80">Apple&apos;s privacy policy</a>, and we can&apos;t access it.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">3. Game Center (Apple)</h2>
            <p>
              If you use Game Center, your scores and achievements are submitted to Apple&apos;s Game Center leaderboards, and the app may show your Game Center name and photo. This is handled by Apple under its privacy policy.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">4. Apple Music</h2>
            <p>
              With your permission, the app uses Apple Music (MusicKit) to search for artists and play short song previews during games. We don&apos;t collect or store your listening history or your music library.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">5. Microphone and speech recognition</h2>
            <p>
              With your permission, the app listens for your spoken answers while you&apos;re answering a question. Speech is converted to text by Apple&apos;s speech recognition, which may process audio on your device or on Apple&apos;s servers, as described in Apple&apos;s privacy policy. The app only uses the result to check your answer. <strong className="text-white">We don&apos;t record, store, or receive your audio or transcripts.</strong>
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">6. Camera and photos</h2>
            <p>
              With your permission:
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong className="text-white">Camera:</strong> used to take a selfie for a player profile and an optional group photo at the end of a multiplayer game. Automatic group photos can be turned off in Settings.</li>
              <li><strong className="text-white">Photo library:</strong> used only when you choose a photo for a player profile, or when you save a party photo to your library.</li>
            </ul>
            <p className="mt-3">
              Photos stay on your device. They&apos;re only shared if you choose to share them, for example from the share sheet.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">7. Notifications</h2>
            <p>
              If you turn on the daily reminder, the app schedules a local notification on your device. No information is sent to us.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">8. Analytics</h2>
            <p>
              We use two services to understand how people use the app and to improve it. Neither is used for advertising, and neither links data to your identity.
            </p>
            <p className="font-medium text-white/90 mt-4">TelemetryDeck</p>
            <p className="mt-1">
              The app sends anonymous usage events to <a href="https://telemetrydeck.com/privacy/" target="_blank" rel="noopener noreferrer" className="text-accent-pink hover:opacity-80">TelemetryDeck</a>, such as &quot;game finished&quot;, the game mode, or a daily streak count. Each install is identified by a random, one-way hashed identifier that can&apos;t be traced back to you or your device. No names, photos, or contact details are sent.
            </p>
            <p className="font-medium text-white/90 mt-4">Microsoft Clarity</p>
            <p className="mt-1">
              The app uses <a href="https://clarity.microsoft.com/" target="_blank" rel="noopener noreferrer" className="text-accent-pink hover:opacity-80">Microsoft Clarity</a> for session analytics. Clarity captures how the app is used, such as taps, scrolling, and which screens are visited, and may create recordings of app sessions so we can see where people get stuck and fix bugs. Clarity assigns a random identifier to sessions; it isn&apos;t linked to your identity.
            </p>
            <p className="mt-3">To protect your privacy:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong className="text-white">Player photos, party photos, and the photo gallery are masked</strong> (hidden) in recordings.</li>
              <li><strong className="text-white">Recording is paused entirely</strong> while the camera is open, while you&apos;re choosing or taking a profile photo, and while the share sheet is showing a photo.</li>
            </ul>
            <p className="mt-3">
              Microsoft processes this data as described in the <a href="https://privacy.microsoft.com/privacystatement" target="_blank" rel="noopener noreferrer" className="text-accent-pink hover:opacity-80">Microsoft Privacy Statement</a>, and keeps it according to Clarity&apos;s data retention policy.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">9. Purchases</h2>
            <p>
              In-app purchases, such as coins and upgrades, are processed by Apple. We never receive your payment details. Apple tells the app what you&apos;ve bought so it can unlock it, and Restore Purchases is available in Settings.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">10. What we don&apos;t do</h2>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>We don&apos;t sell or rent your information.</li>
              <li>We don&apos;t use your information for advertising, and the app shows no ads.</li>
              <li>We don&apos;t track you across apps or websites owned by other companies.</li>
              <li>We don&apos;t ask you to create an account.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">11. Children</h2>
            <p>
              Pop Quiz Party is a general-audience game. We don&apos;t knowingly collect personal information from children. Player profiles and photos stay on the device, and analytics don&apos;t include names or photos. If you believe a child has provided personal information to us, contact us and we&apos;ll help remove it.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">12. Your choices and rights</h2>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong className="text-white">Delete local data:</strong> delete players or photos in the app, or delete the app.</li>
              <li><strong className="text-white">iCloud data:</strong> manage or delete it in your device&apos;s iCloud settings.</li>
              <li><strong className="text-white">Permissions:</strong> change camera, microphone, speech recognition, Apple Music, photos, and notification access at any time in the Settings app.</li>
              <li><strong className="text-white">Analytics data:</strong> because analytics aren&apos;t linked to your identity, we usually can&apos;t find data belonging to a specific person. If you have a request under laws such as the GDPR or CCPA, contact us and we&apos;ll help where we can.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">13. Changes to this policy</h2>
            <p>
              If we change this policy, we&apos;ll update the effective date above and post the new version at popquizparty.com/privacy.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">14. Website</h2>
            <p>
              If you sign up for early access or updates on our website, we collect your email address only. We use it to send updates about Pop Quiz Party and its launch, invite you to beta testing, and share product news. You can unsubscribe at any time using the link in any email, or ask us to delete your email address by contacting us.
            </p>
            <p className="mt-3">Two services help us run the website:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>
                <strong className="text-white">Resend</strong> manages email communications. Your email address is stored according to{" "}
                <a href="https://resend.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-accent-pink hover:opacity-80">
                  Resend&apos;s privacy policy
                </a>.
              </li>
              <li>
                <strong className="text-white">Vercel</strong> hosts the website and may collect standard server logs (IP addresses, request metadata) as part of normal hosting operations.
              </li>
            </ul>
            <p className="mt-3">We never sell or rent your email address.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-3">15. Contact</h2>
            <p>
              Questions or requests: please use our <Link href="/feedback" className="text-accent-pink hover:opacity-80">feedback form</Link>.
            </p>
          </section>

        </div>
      </div>
    </div>
  );
}
