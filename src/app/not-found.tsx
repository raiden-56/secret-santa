import { ButtonLink } from '@/components/ui/Button'
import { GiftBox } from '@/components/animations/GiftBox'

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <GiftBox size={160} float={false} />
      <h1 className="mt-6 text-4xl font-semibold">This gift is empty</h1>
      <p className="mt-3 text-muted">We couldn’t find that page. It may have been deleted, or you might not have access to it.</p>
      <ButtonLink href="/" variant="festive" className="mt-8">
        Back to the home page
      </ButtonLink>
    </div>
  )
}
