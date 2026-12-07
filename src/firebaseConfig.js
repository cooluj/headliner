// Firebase app initialization for Headliner.
// Project: headliner-ujjawal (Firestore (default) database, test mode).
// This module is the only place the Firebase app is created; services
// import the Firestore instance from here.
import { initializeApp } from 'firebase/app';
import { initializeFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyCqorteN_jqVn0V3u_ITzEPUfXm9NTQNqA',
  authDomain: 'headliner-ujjawal.firebaseapp.com',
  projectId: 'headliner-ujjawal',
  storageBucket: 'headliner-ujjawal.firebasestorage.app',
  messagingSenderId: '351997273526',
  appId: '1:351997273526:web:0ca36a6b07609a1b4d0d17',
};

const app = initializeApp(firebaseConfig);

// experimentalForceLongPolling: Firestore's default WebChannel streaming
// transport fails through some proxies/firewalls (the connection errors and
// the client drops into offline mode). Long polling uses plain HTTPS
// requests and works in those environments, at a small latency cost.
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});
export default app;
