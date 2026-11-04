import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, Firestore } from "firebase/firestore";

// Your web app's Firebase configuration provided in the prompt
export const firebaseConfig = {
  apiKey: "AIzaSyAFfFiNr-IW_IWeDrQ1czg5czcsHPqehvU",
  authDomain: "my-bus-57b02.firebaseapp.com",
  projectId: "my-bus-57b02",
  storageBucket: "my-bus-57b02.firebasestorage.app",
  messagingSenderId: "965402443650",
  appId: "1:965402443650:web:f5c2e1cf35c10ee077d99b"
};

// Initialize Firebase safely
export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

let dbInstance: Firestore | null = null;
try {
  dbInstance = getFirestore(app);
} catch (error) {
  console.warn("Firestore initialization notice:", error);
}

export const db = dbInstance;
