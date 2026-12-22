import { supabase } from '../lib/supabaseClient'

export async function submitEnquiry(type, data, token) {
  if (!token) return { data: null, error: new Error('Verification required') }
  try {
    const result = await supabase.functions.invoke('submit-enquiry', {
      body: { type, data, token },
    })
    if (result.error || !result.data?.ok) {
      return { data: null, error: result.error || new Error('Submission failed') }
    }
    return { data: result.data, error: null }
  } catch (error) {
    return { data: null, error }
  }
}
