import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Privacy' }

const ITEMS = [
  ['What we store', 'Your name, email and a securely hashed password (or your Google sign-in). For each event: its details, the people in it, rules, the draw, wishlists, gift reservations and anonymous messages.'],
  ['Who sees the draw', 'Nobody sees the whole list, including the organiser. Each person is only ever sent their own match. The organiser sees who has looked, not who they got.'],
  ['Personal links', 'A personal link works like a key: anyone who has it can open that person’s page. Send it only to them. The organiser can replace a link at any time and the old one stops working.'],
  ['Reservations and messages', 'When your Santa marks a gift on your list, you never see it. Anonymous messages show your Santa as “Your Secret Santa” and never include their name.'],
  ['Deleting data', 'Organisers can delete an event at any time. You can delete your account from the Account page, which also deletes events you organise.'],
  ['No ads, no tracking', 'There are no advertising or analytics trackers. Cookies are only used to keep you signed in.'],
]

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="eyebrow">Privacy</p>
      <h1 className="mt-1 text-4xl font-semibold">How your data is handled</h1>
      <div className="mt-8 space-y-6">
        {ITEMS.map(([title, text]) => (
          <section key={title} className="card p-5">
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="mt-1.5 text-[15px] text-muted">{text}</p>
          </section>
        ))}
      </div>
    </div>
  )
}
