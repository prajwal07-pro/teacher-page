import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBoBmC_14gvNcD2ba4BOPmYRenzmsNqfAo",
  authDomain: "techsprint-edu.firebaseapp.com",
  projectId: "techsprint-edu",
  storageBucket: "techsprint-edu.firebasestorage.app",
  messagingSenderId: "66217903472",
  appId: "1:66217903472:web:e54fe320dd67b7fa16fbb5"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = typeof window !== "undefined" ? getAnalytics(app) : null;
const db = getFirestore(app);
const rtdb = getDatabase(app);
const storage = getStorage(app);
const auth = getAuth(app);

export { app, analytics, db, rtdb, storage, auth };
