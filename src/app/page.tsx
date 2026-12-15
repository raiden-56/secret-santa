import { LandingPage } from '@/components/landing/LandingPage'
import { getUser } from '@/server/session'

export default async function Home() {
  const user = await getUser()
  return <LandingPage signedIn={Boolean(user)} />
}
