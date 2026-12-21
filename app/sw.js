self.addEventListener("install",e=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("push",e=>{let d={};try{d=e.data.json()}catch(x){d={title:"Trajeto Ads",body:e.data?e.data.text():""}}
 e.waitUntil(self.registration.showNotification(d.title||"Lead recebido",{body:d.body||"",icon:"/app/icon.png",badge:"/app/icon.png",data:{url:d.url||"https://claude.ai/artifact/AcbKAFXYujv7bprmhxC1wc"}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(clients.openWindow(e.notification.data.url))});
