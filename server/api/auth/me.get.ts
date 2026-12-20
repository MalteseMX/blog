import { getOptionalAdmin } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const user = await getOptionalAdmin(event)
  return { user }
})
