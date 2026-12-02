
(()=> {
 const $=id=>document.getElementById(id);
 const panel=$('personalMusicPanel'), audio=$('pmAudio'), input=$('pmFileInput');
 if(!panel||!audio||!input)return;
 let tracks=[],index=0,shuffle=false,repeat=false,db=null,objectUrl=null;
 const DB_NAME='royal-arena-personal-music',STORE='tracks';
 function status(s){$('pmStatus').textContent=s}
 function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:'id',autoIncrement:true})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
 function request(req){return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
 async function loadTracks(){try{db=await openDB();tracks=await request(db.transaction(STORE,'readonly').objectStore(STORE).getAll());render();if(tracks.length)status(tracks.length+' song(s) saved on this device.');}catch(e){status('Device playlist storage is unavailable in this browser.');console.warn('Music library:',e)}}
 function render(){const list=$('pmTrackList');list.replaceChildren();tracks.forEach((t,i)=>{const row=document.createElement('div');row.className='pm-track'+(i===index?' pm-active':'');const play=document.createElement('button');play.textContent=i===index&&!audio.paused?'Ⅱ':'▶';play.setAttribute('aria-label','Play '+t.name);play.onclick=()=>playTrack(i);const name=document.createElement('span');name.className='pm-name';name.textContent=t.name;const remove=document.createElement('button');remove.textContent='✕';remove.title='Remove song';remove.onclick=()=>removeTrack(t.id);row.append(play,name,remove);list.append(row)});$('pmNowPlaying').textContent=tracks.length&&tracks[index]?'Now playing: '+tracks[index].name:'No song selected';$('pmPlay').textContent=audio.paused?'▶ Play':'Ⅱ Pause'}
 function useTrack(){if(objectUrl)URL.revokeObjectURL(objectUrl);const t=tracks[index];if(!t)return;objectUrl=URL.createObjectURL(t.file);audio.src=objectUrl;$('pmNowPlaying').textContent='Selected: '+t.name;render()}
 async function playTrack(i){if(!tracks.length)return status('Add an audio file first.');index=(i+tracks.length)%tracks.length;useTrack();try{if(window.__royalStopMusic)window.__royalStopMusic();if(window.musicOn!==undefined)window.musicOn=false;await audio.play();render();status('Playing your selected song.')}catch(e){status('Tap Play to start audio. This browser requires a user gesture.');render()}}
 function next(){if(!tracks.length)return;let n=shuffle&&tracks.length>1?Math.floor(Math.random()*tracks.length):(index+1)%tracks.length;if(!repeat&&index===tracks.length-1&&!shuffle){audio.pause();audio.currentTime=0;render();return}playTrack(n)}
 function previous(){if(audio.currentTime>3){audio.currentTime=0;return}playTrack((index-1+tracks.length)%tracks.length)}
 async function addFiles(files){const valid=[...files].filter(f=>f.type.startsWith('audio/')||/\.(mp3|m4a|aac|ogg|wav|flac)$/i.test(f.name));if(!valid.length)return status('Choose audio files such as MP3, M4A, OGG or WAV.');try{if(!db)db=await openDB();const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE);for(const file of valid)store.add({name:file.name,file});await new Promise((res,rej)=>{tx.oncomplete=res;tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error)});tracks=await request(db.transaction(STORE,'readonly').objectStore(STORE).getAll());render();status(valid.length+' song(s) added and saved on this device.')}catch(e){console.error(e);status('Could not save those files. Check available device storage and try fewer files.')}}
 async function removeTrack(id){const wasCurrent=tracks[index]?.id===id;try{await request(db.transaction(STORE,'readwrite').objectStore(STORE).delete(id));if(wasCurrent){audio.pause();audio.removeAttribute('src');if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=null}tracks=await request(db.transaction(STORE,'readonly').objectStore(STORE).getAll());index=Math.min(index,Math.max(0,tracks.length-1));render();status('Song removed from this device.')}catch(e){status('Could not remove that song.')}}
 $('pmOpen')?.addEventListener('click',()=>panel.classList.toggle('open'));
 document.addEventListener('click',e=>{if(e.target.closest('#lobbyMusicOpen')){panel.classList.add('open')}});
 $('pmClose').onclick=()=>panel.classList.remove('open');
 $('pmPrev').onclick=previous;$('pmNext').onclick=next;
 $('pmPlay').onclick=async()=>{if(!tracks.length)return status('Add an audio file first.');if(audio.paused){if(!audio.src)useTrack();try{if(window.__royalStopMusic)window.__royalStopMusic();await audio.play()}catch(e){status('Tap Play again to start audio.')}}else audio.pause();render()};
 $('pmShuffle').onclick=()=>{shuffle=!shuffle;$('pmShuffle').textContent='Shuffle: '+(shuffle?'On':'Off')};
 $('pmRepeat').onclick=()=>{repeat=!repeat;$('pmRepeat').textContent='Repeat: '+(repeat?'On':'Off')};
 $('pmClear').onclick=async()=>{if(!db||!confirm('Remove every song from this device playlist?'))return;audio.pause();audio.removeAttribute('src');if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=null;await request(db.transaction(STORE,'readwrite').objectStore(STORE).clear());tracks=[];index=0;render();status('Playlist cleared.')};
 input.addEventListener('change',e=>{addFiles(e.target.files);input.value=''});
 audio.addEventListener('play',()=>{window.__royalCustomTrackPlaying=true;render()});audio.addEventListener('pause',()=>{window.__royalCustomTrackPlaying=false;render()});audio.addEventListener('ended',()=>{window.__royalCustomTrackPlaying=false;if(repeat){audio.currentTime=0;audio.play().catch(()=>{})}else next()});
 window.addEventListener('beforeunload',()=>{if(objectUrl)URL.revokeObjectURL(objectUrl)});
 loadTracks();
})();
