
/*
 * GK TEXTILES - Firebase Cloud Sync
 * Firebase Authentication + Cloud Firestore
 */

import { initializeApp } from
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut
} from
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// ----------------------------------
// 1. FIREBASE CONFIGURATION
// ----------------------------------

const firebaseConfig = {
  apiKey: "AIzaSyDCZeuvOuzQilkDuOGJwK3iwXR08jSXe8M",
  authDomain: "gk-textiles.firebaseapp.com",
  projectId: "gk-textiles",
  storageBucket: "gk-textiles.firebasestorage.app",
  messagingSenderId: "730092806740",
  appId: "1:730092806740:web:6b85100d8b463d0c9fc3c1",
  measurementId: "G-DJ0EZ1365Q"
};

// ----------------------------------
// 2. INITIALIZE FIREBASE
// ----------------------------------

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const db = getFirestore(app);

// ----------------------------------
// 3. USER DATA DOCUMENT
// ----------------------------------

function getUserDataRef(uid) {
  return doc(db, "users", uid, "appData", "main");
}

// ----------------------------------
// 4. FIREBASE AUTHENTICATION
// ----------------------------------

window.gkFirebaseAuth = {

  async signIn(email, password) {
    const result = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    return result.user;
  },

  async signInWithEmailAndPassword(email, password) {
    return this.signIn(email, password);
  },

  async signUp(email, password) {
    const result = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    return result.user;
  },

  async signOut() {
    await signOut(auth);
  }

};

// ----------------------------------
// 5. SAVE DATA TO CLOUD
// ----------------------------------

window.gkCloudSave = async function(snapshot) {

  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please login to Firebase first.");
  }

  if (!snapshot || typeof snapshot !== "object") {
    throw new Error("Invalid GK TEXTILES data snapshot.");
  }

  const dataRef = getUserDataRef(user.uid);

  await setDoc(dataRef, {
    snapshot: snapshot,
    updatedAt: serverTimestamp()
  });

  console.log("GK TEXTILES: Cloud save successful");

  return true;
};

// ----------------------------------
// 6. RESTORE DATA FROM CLOUD
// ----------------------------------

window.gkApplyCloudSnapshot = async function(
  snapshot,
  exists
) {

  if (exists && snapshot) {

    if (typeof window.applyDbSnapshot === "function") {
      window.applyDbSnapshot(snapshot);
    }

    console.log("GK TEXTILES: Cloud data restored");

    return true;
  }

  if (!exists) {

    console.log(
      "GK TEXTILES: No cloud data found. Uploading local data."
    );

    if (typeof window.buildDbSnapshot === "function") {
      const localSnapshot = window.buildDbSnapshot();

      await window.gkCloudSave(localSnapshot);
    }

    return true;
  }

  return false;
};

// ----------------------------------
// 7. LOGIN CALLBACKS
// ----------------------------------

window.gkOnUserSignedIn = function(email) {

  console.log("Firebase user signed in:", email);

};

window.gkOnUserSignedOut = function() {

  console.log("Firebase user signed out");

};

// ----------------------------------
// 8. AUTH STATE LISTENER
// ----------------------------------

let lastHandledUid = null;

onAuthStateChanged(auth, async (user) => {

  if (user) {

    // Avoid processing the same login repeatedly.
    if (lastHandledUid === user.uid) {
      return;
    }

    lastHandledUid = user.uid;

    try {

      console.log("Loading GK TEXTILES cloud data...");

      const dataRef = getUserDataRef(user.uid);

      const docSnap = await getDoc(dataRef);

      if (docSnap.exists()) {

        const cloudData = docSnap.data();

        await window.gkApplyCloudSnapshot(
          cloudData.snapshot,
          true
        );

      } else {

        await window.gkApplyCloudSnapshot(
          null,
          false
        );

      }

      window.gkOnUserSignedIn(user.email);

    } catch (error) {

      console.error("Firebase restore error:", error);

    }

  } else {

    lastHandledUid = null;

    window.gkOnUserSignedOut();

  }

});

console.log("GK TEXTILES Firebase Sync initialized.");
