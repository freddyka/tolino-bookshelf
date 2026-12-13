import {createRoot} from "react-dom/client";
import {useEffect,useState} from "react";
import Bookshelf from "./Bookshelf";
import "./base.css";

const language=new URLSearchParams(location.search).get("lang") || navigator.language;
const lang=language.split("-")[0]==="de"?"de":"en";
document.documentElement.lang=lang;
const preference=matchMedia("(prefers-reduced-motion: reduce)");

function App(){
  const [reduce,setReduce]=useState(preference.matches);
  useEffect(()=>{
    const update=()=>setReduce(preference.matches);
    preference.addEventListener("change",update);
    return ()=>preference.removeEventListener("change",update);
  },[]);
  return <>
    <h1>{lang==="de"?"Tolino-Bücherregal":"Tolino bookshelf"}</h1>
    <Bookshelf lang={lang} reduce={reduce}/>
  </>;
}

createRoot(document.getElementById("root")!).render(<App/>);
