require("dotenv").config();
const express=require("express");
const path=require("path");
const app=express();
app.use(express.json({limit:"1mb"}));
app.use(express.static(path.join(__dirname,"../public")));

app.post("/api/translate",async(req,res)=>{
  const {text,source="jv",target="id"}=req.body||{};
  if(typeof text!=="string"||!text.trim())return res.status(400).json({error:"Teks ucapan kosong."});
  const endpoint=process.env.TRANSLATION_API_URL;
  const key=process.env.TRANSLATION_API_KEY;
  if(!endpoint)return res.status(503).json({error:"TRANSLATION_API_URL belum dikonfigurasi. Tambahkan penyedia terjemahan yang mendukung Bahasa Jawa."});
  try{
    const response=await fetch(endpoint,{
      method:"POST",
      headers:{"Content-Type":"application/json",...(key?{"Authorization":`Bearer ${key}`}:{})},
      body:JSON.stringify({q:text,source,target,format:"text",api_key:key||undefined})
    });
    if(!response.ok)throw new Error(`Provider HTTP ${response.status}`);
    const data=await response.json();
    const translation=data.translatedText||data.translation||data.text;
    if(!translation)throw new Error("Format respons provider tidak dikenali.");
    res.json({translation,source,target});
  }catch(err){res.status(502).json({error:"Penerjemah gagal: "+err.message});}
});
const port=process.env.PORT||3000;
app.listen(port,()=>console.log(`ORIGIN TRANSLATE berjalan di http://localhost:${port}`));
