import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getFunctions } from 'firebase/functions'

const firebaseConfig = {
  apiKey: 'AIzaSyDrYHdK0D5x5kNKGT4hzRbGH1GpV9kE-60',
  authDomain: 'msu-sdvs.firebaseapp.com',
  projectId: 'msu-sdvs',
  storageBucket: 'msu-sdvs.firebasestorage.app',
  messagingSenderId: '792431399306',
  appId: '1:792431399306:web:78cdd8604db77c84a8b873'
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const db = getFirestore(app)
export const functions = getFunctions(app, 'us-central1')

export default app
