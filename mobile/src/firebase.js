const firebaseConfig={apiKey:"AIzaSyDYc10RtyuCPtsDAXDNaaByvci2ng6DVOc",authDomain:"snakes-3eed9.firebaseapp.com",databaseURL:"https://snakes-3eed9-default-rtdb.firebaseio.com",projectId:"snakes-3eed9",storageBucket:"snakes-3eed9.firebasestorage.app",messagingSenderId:"981267337532",appId:"1:981267337532:web:b35f20b35f6326c9a70e39"};
const [appSdk,authSdk,dbSdk]=await Promise.all([import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js"),import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),import("https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js")]);
const app=appSdk.getApps()[0]||appSdk.initializeApp(firebaseConfig);
export const auth=authSdk.getAuth(app);
export const db=dbSdk.getDatabase(app);
export const authChanges=callback=>authSdk.onAuthStateChanged(auth,callback);
export async function signIn(email,password){const r=await authSdk.signInWithEmailAndPassword(auth,email,password);return r.user;}
export async function register(email,password,displayName){
 const name=String(displayName||email.split("@")[0]).trim().slice(0,18);
 if(name.length<3)throw new Error("Choose a player name with at least 3 characters.");
 const r=await authSdk.createUserWithEmailAndPassword(auth,email,password);
 await authSdk.updateProfile(r.user,{displayName:name});
 const code="RA"+Math.random().toString(36).slice(2,8).toUpperCase();
 await dbSdk.set(dbSdk.ref(db,"players/"+r.user.uid),{name,nameKey:name.toLowerCase(),elo:1000,starRating:"5.0",wins:0,losses:0,gamesPlayed:0,friendCode:code,createdAt:Date.now()});
 await authSdk.sendEmailVerification(r.user);
 return r.user;
}
export async function signOut(){return authSdk.signOut(auth);}
export async function searchPlayers(term){
 const value=String(term||"").trim().toLowerCase();if(value.length<3)throw new Error("Enter at least 3 characters.");
 const snap=await dbSdk.get(dbSdk.ref(db,"players"));const all=snap.val()||{};
 return Object.entries(all).filter(([uid,p])=>uid!==auth.currentUser?.uid&&((p.nameKey||"").includes(value)||String(p.friendCode||"").toLowerCase()===value)).slice(0,12).map(([uid,p])=>({uid,name:p.name||"Player",friendCode:p.friendCode||""}));
}
export async function sendFriendRequest(target){
 const user=auth.currentUser;if(!user)throw new Error("Sign in to add friends.");
 if(!target?.uid||target.uid===user.uid)throw new Error("Choose another player.");
 const id=crypto.randomUUID().replaceAll("-","");const base=dbSdk.ref(db);
 await dbSdk.set(dbSdk.child(base,`friendRequests/${target.uid}/${id}`),{from:user.uid,fromName:user.displayName||user.email?.split("@")[0]||"Player",at:Date.now()});
 await dbSdk.set(dbSdk.child(base,`outgoingRequests/${user.uid}/${target.uid}`),{requestId:id,toName:target.name||"Player",at:Date.now()});
 return id;
}
export function watchFriendRequests(callback){
 const user=auth.currentUser;if(!user)return()=>{};
 return dbSdk.onValue(dbSdk.ref(db,`friendRequests/${user.uid}`),snap=>callback(Object.entries(snap.val()||{}).map(([id,v])=>({id,...v}))));
}
export function watchPlayerPresence(uid,callback){
 return dbSdk.onValue(dbSdk.ref(db,`presence/${uid}`),snap=>callback(snap.val()||{}));
}
export function firebaseStatus(){return {connected:!!auth,project:firebaseConfig.projectId,user:auth.currentUser||null};}
