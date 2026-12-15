'use client'
import { Button } from '@/components/ui/Button'

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <h1 className="text-4xl font-semibold">Something went wrong</h1>
      <p className="mt-3 text-muted">The elves dropped something. Please try again in a moment.</p>
      <Button variant="festive" className="mt-8" onClick={reset}>
        Try again
      </Button>
    </div>
  )
}
