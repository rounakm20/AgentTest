import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

/** Reads a one-time confirmation message passed via navigate(..., { state: { flash } }). */
export function useFlash() {
  const location = useLocation()
  const navigate = useNavigate()
  const [message, setMessage] = useState(location.state?.flash ?? null)

  useEffect(() => {
    if (location.state?.flash) {
      navigate(location.pathname + location.search, { replace: true, state: null })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return [message, () => setMessage(null)]
}
