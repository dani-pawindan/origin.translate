// Set this to your deployed HTTPS backend URL when hosting frontend separately.
const API_BASE = "";
const $ = (id) => document.getElementById(id);
const listenBtn = $("listenBtn"), stopBtn = $("stopBtn");
let recognition = null, isListening = false, latestTranslation = "";
let historyItems = JSON.parse(localStorage.getItem("originHistory") || "[]");

function showHistory(){
  const box=$("historyList");
  if(!historyItems.length){box.textContent="Belum ada riwayat.";return;}
  box.innerHTML="";
  historyItems.slice(0,12).forEach(item=>{
    const el=document.createElement("div");el.className="history-item";
    const a=document.createElement("strong");a.textContent=item.heard;
    const b=document.createElement("span");b.textContent=item.translation;
    el.append(a,b);box.append(el);
  });
}
function addHistory(heard,translation){
  historyItems.unshift({heard,translation,at:Date.now()});
  historyItems=historyItems.slice(0,30);
  localStorage.setItem("originHistory",JSON.stringify(historyItems));showHistory();
}
async function translateText(text){
  $("translated").textContent="Menerjemahkan…";
  try{
    const res=await fetch(`${API_BASE}/api/translate`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text,source:"jv",target:"id"})});
    const data=await res.json();
    if(!res.ok) throw new Error(data.error||"Layanan terjemahan belum tersedia.");
    latestTranslation=data.translation||"";
    $("translated").textContent=latestTranslation||"Terjemahan kosong.";
    $("speakBtn").disabled=!latestTranslation;
    if(latestTranslation)addHistory(text,latestTranslation);
  }catch(err){
    latestTranslation="";
    $("translated").textContent="Belum dapat diterjemahkan. Hubungkan layanan penerjemah yang mendukung Bahasa Jawa (jv) pada server.";
    $("notice").textContent=err.message+" Ucapan asli tetap ditampilkan; jangan anggap hasil demo sebagai terjemahan.";
    $("speakBtn").disabled=true;
  }
}
function setListening(on){
  isListening=on;listenBtn.classList.toggle("active",on);$("wave").classList.toggle("on",on);
  $("listenLabel").textContent=on?"Sedang mendengarkan…":"Mulai mendengarkan";
  $("status").textContent=on?"Mikrofon aktif":"Siap mendengarkan";
  stopBtn.disabled=!on;
}
function startListening(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){$("notice").textContent="Browser ini tidak menyediakan Speech Recognition. Coba Chrome Android terbaru.";return;}
  if(recognition){try{recognition.stop()}catch(e){}}
  recognition=new SR();
  recognition.lang="jv-ID"; // Prioritas Jawa; browser/provider harus benar-benar mendukung kode ini.
  recognition.continuous=true;recognition.interimResults=true;
  recognition.onstart=()=>setListening(true);
  recognition.onresult=(event)=>{
    let finalText="";
    let interim="";
    for(let i=event.resultIndex;i<event.results.length;i++){
      const t=event.results[i][0].transcript;
      if(event.results[i].isFinal) finalText+=t+" "; else interim+=t;
    }
    if(finalText.trim()){
      $("heard").textContent=finalText.trim();
      translateText(finalText.trim());
    }else if(interim){$("heard").textContent=interim+" …";}
  };
  recognition.onerror=(e)=>{
    $("notice").textContent="Pengenalan suara: "+e.error+". Bahasa Jawa mungkin belum didukung oleh layanan suara browser.";
    setListening(false);
  };
  recognition.onend=()=>{setListening(false);};
  try{recognition.start()}catch(e){$("notice").textContent="Tidak dapat memulai mikrofon: "+e.message;}
}
function stopListening(){if(recognition){try{recognition.stop()}catch(e){}}setListening(false);}
listenBtn.addEventListener("click",()=>isListening?stopListening():startListening());
stopBtn.addEventListener("click",stopListening);
$("speakBtn").addEventListener("click",()=>{
  if(!latestTranslation||!("speechSynthesis" in window))return;
  speechSynthesis.cancel();
  const utter=new SpeechSynthesisUtterance(latestTranslation);utter.lang="id-ID";utter.rate=0.95;speechSynthesis.speak(utter);
});
$("clearBtn").addEventListener("click",()=>{$("heard").textContent="Ucapan yang dikenali akan muncul di sini…";$("translated").textContent="Terjemahan akan muncul di sini.";latestTranslation="";$("speakBtn").disabled=true;});
$("clearHistory").addEventListener("click",()=>{historyItems=[];localStorage.removeItem("originHistory");showHistory();});
showHistory();
