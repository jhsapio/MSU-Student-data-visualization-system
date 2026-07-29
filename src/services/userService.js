import { httpsCallable } from 'firebase/functions'
import { functions } from '../firebase/config.js'

export async function createUser(user) {
  const callable = httpsCallable(functions, 'createUser')

  return await callable(user)
}
