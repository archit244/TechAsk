import { submitEnquiry } from './enquiryService'
export const insertCourseEnquiry = (data, token) => submitEnquiry('course', data, token)
