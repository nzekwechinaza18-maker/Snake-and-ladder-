/* Royal Arena Firebase Cloud Messaging background handler.
   This worker only displays notifications sent by the authenticated Royal Arena backend. */
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");
firebase.initializeApp({
 apiKey:"AIzaSyDYc10RtyuCPtsDAXDNaaByvci2ng6DVOc",
 authDomain:"snakes-3eed9.firebaseapp.com",
 databaseURL:"https://snakes-3eed9-default-rtdb.firebaseio.com",
 projectId:"snakes-3eed9",
 storageBucket:"snakes-3eed9.firebasestorage.app",
 messagingSenderId:"981267337532",
 appId:"1:981267337532:web:b35f20b35f6326c9a70e39"
});
const messaging=firebase.messaging();
messaging.onBackgroundMessage(payload=>{
 const title=payload.notification?.title||payload.data?.title||"Royal Arena";
 const body=payload.notification?.body||payload.data?.body||"You have a new update.";
 return self.registration.showNotification(title,{
  body,icon:"/favicon.ico",badge:"/favicon.ico",
  data:{url:payload.data?.url||"/",eventId:payload.data?.eventId||"royal-arena"}
 });
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 const target=event.notification.data?.url||"/";
 event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{
  for(const client of list){if("focus" in client){client.navigate(target);return client.focus();}}
  return clients.openWindow(target);
 }));
});
