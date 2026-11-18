// firebase-config.js
// Configuración e inicialización centralizada de Firebase para Zona Segura.
// Este archivo se importa como módulo ES en cada página (index.html, registro.html, perfil.html, etc.)

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    sendEmailVerification,
    sendPasswordResetEmail,
    updateProfile
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";

import {
    getFirestore,
    doc,
    setDoc,
    getDoc,
    updateDoc,
    deleteDoc,
    collection,
    addDoc,
    query,
    where,
    orderBy,
    onSnapshot,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyDjHql14G4Vto7vyrLsVHhBLqieWqf7-5M",
    authDomain: "zona-segura-d2af4.firebaseapp.com",
    projectId: "zona-segura-d2af4",
    storageBucket: "zona-segura-d2af4.firebasestorage.app",
    messagingSenderId: "488799820022",
    appId: "1:488799820022:web:a88d09bea94669778c34d7"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Evita que una petición se quede colgada para siempre (por ejemplo, si un
// bloqueador de anuncios o el firewall de la red bloquea la conexión).
// Reutilizable desde cualquier página que importe este archivo.
function conTimeout(promesa, ms = 15000, mensaje = "La operación tardó demasiado. Revisa tu conexión o desactiva bloqueadores de anuncios/privacidad.") {
    return Promise.race([
        promesa,
        new Promise((_, reject) => setTimeout(() => reject(new Error(mensaje)), ms))
    ]);
}

export {
    app,
    auth,
    db,
    conTimeout,
    // auth
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    sendEmailVerification,
    sendPasswordResetEmail,
    updateProfile,
    // firestore
    doc,
    setDoc,
    getDoc,
    updateDoc,
    deleteDoc,
    collection,
    addDoc,
    query,
    where,
    orderBy,
    onSnapshot,
    serverTimestamp
};
