import { HtmlEditor } from './components/HtmlEditor'

const licenseValidateUrl = import.meta.env.VITE_LICENSE_VALIDATE_URL as string | undefined
const licenseKey = import.meta.env.VITE_LICENSE_KEY as string | undefined
const apiKeyFromEnv = (import.meta.env.VITE_HTML_EDITOR_API_KEY as string | undefined)?.trim()

function App() {
  return (
    <HtmlEditor
      {...(apiKeyFromEnv ? { apiKey: apiKeyFromEnv } : {})}
      licenseValidateUrl={licenseValidateUrl}
      licenseKey={licenseKey}
    />
  )
}

export default App
