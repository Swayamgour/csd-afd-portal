import { EmptyState, HomeLink } from '../components/common/States.jsx'
import { useTranslation } from '../i18n/index.js'

export default function NotFound() {
  const { isHindi } = useTranslation()
  return (
    <div className="wrap">
      <EmptyState
        title={isHindi ? 'पृष्ठ नहीं मिला' : 'Page not found'}
        text={isHindi ? 'आप जिस पृष्ठ की तलाश कर रहे हैं वह उपलब्ध नहीं है।' : 'The page you are looking for could not be found.'}
        action={<HomeLink />}
      />
    </div>
  )
}
