import { initializeApp } from
    "https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js";

import { getAuth } from
    "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";

import { getFirestore } from
    "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCp5NCucs2BrSFiEU8uCoMvYX-ATrKE6Bo",
  authDomain: "crud-peliculas-e5477.firebaseapp.com",
  projectId: "crud-peliculas-e5477",
  storageBucket: "crud-peliculas-e5477.firebasestorage.app",
  messagingSenderId: "890623583071",
  appId: "1:890623583071:web:8ec2346ce20d1c42c3ccea"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };