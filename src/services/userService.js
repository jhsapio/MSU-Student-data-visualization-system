import { httpsCallable } from 'firebase/functions'
import { functions } from 'src/firebase/config'

export async function createUser(user) {
  const callable = httpsCallable(functions, 'createUser')

  return await callable(user)
}
