import {useState,type FormEvent} from "react";
import {importText,exportText,byteLimit,catalogue,type Book} from "./reader";
import s from "./Bookshelf.module.css";

function same(a:Book,b:Book){
  return a.title===b.title&&a.authors===b.authors;
}

function Search({de,add}:{de:boolean;add:(books:Book[])=>void}){
  const [submitted,setSubmitted]=useState("");
  const [pending,setPending]=useState(false);
  const [message,setMessage]=useState("");
  const [matches,setMatches]=useState<ReturnType<typeof catalogue>>([]);
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const query=String(new FormData(event.currentTarget).get("search")||"").trim();
    if(!query||pending)return;
    setPending(true);
    setSubmitted(query);
    setMatches([]);
    setMessage("");
    try{
      const response=await fetch("https://gutendex.com/books/?search="+encodeURIComponent(query),{
        signal:AbortSignal.timeout(8500),credentials:"omit",referrerPolicy:"no-referrer"
      });
      if(!response.ok)throw Error();
      const results=catalogue(await response.json());
      setMatches(results);
      if(!results.length)setMessage(de?"Keine Treffer.":"No results.");
    }catch{
      setMessage(de?"Gutendex ist gerade nicht erreichbar.":"Gutendex is unavailable.");
    }finally{
      setPending(false);
    }
  }
  return <section>
    <h2>Project Gutenberg</h2>
    <p>{de?"Nur der Suchbegriff geht an den Katalogdienst Gutendex.":"Only the search terms go to the Gutendex catalogue."}</p>
    <form onSubmit={submit}>
      <input type="search" name="search" required maxLength={150} readOnly={pending}
        aria-label={de?"Titel oder Autor":"Title or author"} placeholder={de?"Titel oder Autor":"Title or author"}/>
      <button disabled={pending}>{de?"Suchen":"Search"}</button>
    </form>
    <p role="status">{pending?(de?"Suche läuft …":"Searching…"):message}</p>
    {submitted&&<a href={"https://www.gutenberg.org/ebooks/search/?query="+encodeURIComponent(submitted)} target="_blank" rel="noreferrer">
      {de?"Direkt bei Project Gutenberg suchen":"Search Project Gutenberg directly"}</a>}
    {matches.map(({id,book})=><div key={id} className={s.line}>
      <div>
        <a target="_blank" rel="noreferrer" href={"https://www.gutenberg.org/ebooks/"+id}>{book.title}</a>
        <span>{book.authors}</span>
      </div>
      <button type="button" onClick={()=>add([book])}>{de?"Merken":"Save"}</button>
    </div>)}
  </section>;
}

export default function Bookshelf({lang}:{lang:string;reduce?:boolean}){
  const de=lang==="de";
  const [books,setBooks]=useState<Book[]>([]);
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  function add(incoming:Book[]){
    const updated=[...books];
    for(const book of incoming){
      const index=updated.findIndex(item=>same(item,book));
      if(index===-1)updated.push(book);
      else if(book.percent!==undefined||book.page!==undefined)updated[index]=book;
    }
    if(updated.length>250){
      setMessage(de?"Maximal 250 Titel pro Regal.":"This shelf holds up to 250 books.");
      return;
    }
    setBooks(updated);
    setMessage(de?updated.length+" Titel im Regal.":updated.length+" on the shelf.");
  }
  async function load(files:File[]){
    if(!files.length)return;
    if(files.length>50||files.some(file=>file.size>byteLimit)){
      setMessage(de?"Maximal 50 Dateien mit je 2 MiB.":"Select up to 50 files of 2 MiB each.");
      return;
    }
    setBusy(true);
    try{
      const incoming:Book[]=[];
      for(const file of files)incoming.push(...importText(await file.text()));
      add(incoming);
    }catch{
      setMessage(de?"Import abgebrochen. Prüfe Dateiformat und Buchtitel.":"Import cancelled. Check the file format and title.");
    }finally{
      setBusy(false);
    }
  }
  function save(){
    const a=document.createElement("a");
    const file=new Blob([exportText(books)],{type:"application/json"});
    a.href=URL.createObjectURL(file);
    a.download="bookshelf.json";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }

  return <div className={s.layout}>
    <section>
      <h2>{de?"Lesestände":"Reading progress"}</h2>
      <p>{de?"Öffne eine KOReader-Datei aus dem .sdr-Ordner oder ein gespeichertes Regal. Deine Liste bleibt bis zum Neuladen im Browser.":"Open a KOReader sidecar from a .sdr folder or a saved shelf. The list stays in your browser until you reload."}</p>
      <label className={s.file}>
        metadata.epub.lua · metadata.pdf.lua · bookshelf.json
        <input type="file" accept=".json,.lua" multiple disabled={busy} onChange={event=>{
          const files=Array.from(event.currentTarget.files||[]);
          event.currentTarget.value="";
          void load(files);
        }}/>
      </label>
      <p role="status">{busy?(de?"Dateien werden gelesen …":"Reading files…"):message}</p>
      {books.map((book,i)=><div key={i} className={s.line}>
        <div>
          <strong>{book.title}</strong><span>{book.authors}</span>
          {book.percent!==undefined&&<progress value={book.percent} max="100" aria-label={book.title}/>}
          <span>
            {book.percent===undefined?"":book.percent+"% "}
            {book.page!==undefined?(de?"Seite ":"Page ")+book.page+(book.pages?" / "+book.pages:""):book.percent===undefined?(de?"Kein Lesestand":"No progress recorded"):""}
          </span>
        </div>
        <button type="button" disabled={busy} aria-label={(de?"Entfernen ":"Remove ")+book.title}
          onClick={()=>{setBooks(books.filter((_,index)=>index!==i));setMessage("")}}>×</button>
      </div>)}
      {!!books.length&&<button type="button" onClick={save}>{de?"Regal als JSON speichern":"Export shelf as JSON"}</button>}
    </section>
    <Search de={de} add={incoming=>{if(!busy)add(incoming)}}/>
  </div>;
}
