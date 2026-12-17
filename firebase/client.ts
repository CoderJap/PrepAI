import { initializeApp, getApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfigFromEnv = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

const hasFirebaseEnvConfig = Object.values(firebaseConfigFromEnv).some(Boolean);
if (
  hasFirebaseEnvConfig &&
  [
    firebaseConfigFromEnv.apiKey,
    firebaseConfigFromEnv.authDomain,
    firebaseConfigFromEnv.projectId,
    firebaseConfigFromEnv.storageBucket,
    firebaseConfigFromEnv.messagingSenderId,
    firebaseConfigFromEnv.appId,
  ].some((value) => !value)
) {
  throw new Error("Set all required NEXT_PUBLIC_FIREBASE_* values in .env.local.");
}

const firebaseConfig = hasFirebaseEnvConfig
  ? firebaseConfigFromEnv
  : {
      apiKey: "AIzaSyA9YTIlZ5OZpnuUeDEU_W2bJj9nesq37ew",
      authDomain: "prepai-1c37e.firebaseapp.com",
      projectId: "prepai-1c37e",
      storageBucket: "prepai-1c37e.firebasestorage.app",
      messagingSenderId: "696280323994",
      appId: "1:696280323994:web:7605249922e1ea6ffecc23",
      measurementId: "G-2PXKQZZ1WH",
    };

// Initialize Firebase
const app = !getApps.length ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);
