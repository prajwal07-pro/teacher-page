import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyB9MHSdDixCSoAKqTImnAdJO63TzRnY2pE",
  authDomain: "inventra-aba43.firebaseapp.com",
  projectId: "inventra-aba43",
  storageBucket: "inventra-aba43.firebasestorage.app",
  messagingSenderId: "1052982287451",
  appId: "1:1052982287451:web:e54fe320dd67b7fa16fbb5"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = typeof window !== "undefined" ? getAnalytics(app) : null;
const db = getFirestore(app);
const rtdb = getDatabase(app);
const storage = getStorage(app);
const auth = getAuth(app);

export { app, analytics, db, rtdb, storage, auth };