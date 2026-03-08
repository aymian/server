import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyAgxKGoNwVDJIX69Uqf85UsJkIBpqH0FiA",
    authDomain: "vella-72b70.firebaseapp.com",
    projectId: "vella-72b70",
    storageBucket: "vella-72b70.firebasestorage.app",
    messagingSenderId: "1055859893655",
    appId: "1:1055859893655:web:53d1235735a056235490d2",
    measurementId: "G-677QKYD727"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
