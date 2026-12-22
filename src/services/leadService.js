import { submitEnquiry } from './enquiryService'
export const insertLead = (data, token) => submitEnquiry('lead', data, token)
