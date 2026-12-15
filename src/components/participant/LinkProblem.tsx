import { ButtonLink } from '@/components/ui/Button'
import { GiftBox } from '@/components/animations/GiftBox'
import { FestiveFrame } from './FestiveFrame'

export function LinkProblem({ title, message }: { title: string; message: string }) {
  return (
    <FestiveFrame>
      <div className="flex flex-col items-center py-10 text-center">
        <GiftBox size={160} float={false} />
        <h1 className="mt-6 text-3xl font-semibold">{title}</h1>
        <p className="mt-3 max-w-md text-ivory/75">{message}</p>
        <ButtonLink href="/" variant="gold" className="mt-8">
          Go to the home page
        </ButtonLink>
      </div>
    </FestiveFrame>
  )
}
