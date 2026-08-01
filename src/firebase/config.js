import { initializeApp, getApps, getApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyDrYHdK0D5x5kNKGT4hzRbGH1GpV9kE-60',
  authDomain: 'msu-sdvs.firebaseapp.com',
  projectId: 'msu-sdvs',
  storageBucket: 'msu-sdvs.firebasestorage.app',
  messagingSenderId: '792431399306',
  appId: '1:792431399306:web:78cdd8604db77c84a8b873'
}

// Main Firebase App
const app = getApps().length ? getApp() : initializeApp(firebaseConfig)

// Main Auth (used for login)
export const auth = getAuth(app)

// Firestore
export const db = getFirestore(app)

// Secondary Firebase App (used only for creating users)
const secondaryApp =
  getApps().find(app => app.name === 'Secondary') ||
  initializeApp(firebaseConfig, 'Secondary')

export const secondaryAuth = getAuth(secondaryApp)
export const secondaryDb = getFirestore(secondaryApp)

export default app