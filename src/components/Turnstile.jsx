import { useEffect, useRef, useState } from 'react'

export default function Turnstile({ action, onToken }) {
  const container = useRef(null)
  const [failed, setFailed] = useState(false)
  // The site key is public; the secret stays on the server.
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY || '0x4AAAAAAG8eoxapB41bfS6j'

  useEffect(() => {
    if (!siteKey) return
    let disposed = false
    let widgetId
    const node = container.current
    const fail = () => {
      if (!disposed) {
        onToken('')
        setFailed(true)
      }
    }
    const render = () => {
      if (disposed || !node || !window.turnstile) return
      setFailed(false)
      widgetId = window.turnstile.render(node, {
        sitekey: siteKey,
        action,
        callback: token => onToken(token),
        'expired-callback': () => onToken(''),
        'error-callback': fail,
      })
    }
    let script = document.querySelector('script[data-turnstile]')
    const isNew = !script && !window.turnstile
    if (isNew) {
      script = document.createElement('script')
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      script.dataset.turnstile = 'true'
    }
    if (window.turnstile) render()
    else {
      script.addEventListener('load', render)
      script.addEventListener('error', fail)
      if (isNew) document.head.appendChild(script)
    }
    return () => {
      disposed = true
      script?.removeEventListener('load', render)
      script?.removeEventListener('error', fail)
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId)
    }
  }, [action, onToken, siteKey])

  if (!siteKey) return <p role="alert">Verification is unavailable. Please try again later.</p>
  return (
    <div>
      <div ref={container} />
      {failed && <p role="alert">Verification failed to load. Please refresh and try again.</p>}
    </div>
  )
}
