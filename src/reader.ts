export type Book={
  title:string;
  authors?:string;
  percent?:number;
  page?:number;
  pages?:number;
};

export const byteLimit=2*1024*1024;

function validPage(value:unknown):value is number{
  return typeof value==="number"&&Number.isSafeInteger(value)&&value>=1&&value<=1000000;
}

function clean(value:unknown){
  if(typeof value!=="string")return;
  const text=value.trim().replace(/\s+/g," ");
  if(!text||text.length>360||/[\u0000-\u001f]/.test(text))return;
  return text;
}

// Always build a fresh record. Unknown properties (including annotations and paths) stay out.
function sanitize(value:unknown):Book{
  if(!value||typeof value!=="object")throw Error("Expected book data");
  const input=value as Record<string,unknown>;
  const title=clean(input.title),authors=clean(input.authors);
  if(!title)throw Error("A book title is required");
  const result:Book={title};
  if(authors)result.authors=authors;
  if(input.percent!==undefined){
    const percent=input.percent;
    if(typeof percent!=="number"||!Number.isFinite(percent)||percent<0||percent>100)throw Error("Invalid percentage");
    result.percent=Math.round(percent*100)/100;
  }
  if(validPage(input.pages))result.pages=input.pages;
  if(validPage(input.page)&&(!result.pages||input.page<=result.pages))result.page=input.page;
  return result;
}

// KOReader's sidecar is a Lua data table. Parse just the literal subset, never run it.
function sidecar(source:string):Book{
  const tokens=/\s+|--[^\r\n]*|return\b|true\b|false\b|nil\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|"(?:[^"\\]|\\[\s\S])*"|[{}[\]=,]/y;
  let index=0;
  function take(){
    while(index<source.length){
      tokens.lastIndex=index;
      const word=tokens.exec(source)?.[0];
      if(!word)throw Error("Unsupported Lua expression");
      index=tokens.lastIndex;
      if(!word.startsWith("--")&&!/^\s/.test(word))return word;
    }
    return "";
  }
  function expect(word:string){
    if(take()!==word)throw Error("Malformed sidecar");
  }
  const picked=new Map<string,string>();
  function table(level:number,props=false){
    if(level>48)throw Error("Too many nested tables");
    let next=take();
    while(next!=="}"){
      if(next!=="[")throw Error("Expected field");
      const key=take();
      expect("]");
      expect("=");
      const value=take();
      if(value==="{"){
        table(level+1,level===0&&key==='"doc_props"');
      }else{
        if(!value||!/^["\dtfn-]/.test(value))throw Error("Expected value");
        const progress=level===0&&['"percent_finished"','"doc_pages"','"last_page"','"page"'].includes(key);
        const description=props&&(key==='"title"'||key==='"authors"');
        if(progress||description){
          if(picked.has(key))throw Error("Duplicate book field");
          picked.set(key,value);
        }
      }
      next=take();
      if(next===",")next=take();
      else if(next!=="}")throw Error("Missing comma");
    }
  }
  expect("return");
  expect("{");
  table(0);
  expect("");
  const raw=picked.get('"percent_finished"');
  return sanitize({
    title:JSON.parse(picked.get('"title"')??"null"),
    authors:JSON.parse(picked.get('"authors"')??"null"),
    percent:raw===undefined?undefined:Number(raw)*100,
    page:Number(picked.get('"last_page"')??picked.get('"page"')),
    pages:Number(picked.get('"doc_pages"'))
  });
}

export function importText(source:string):Book[]{
  if(source.length>byteLimit)throw Error("File too large");
  const text=source.trim();
  if(!text.startsWith("{"))return [sidecar(text)];
  const json=JSON.parse(text);
  if(json?.format!=="tolino-shelf/1"||!Array.isArray(json.books)||json.books.length>250)throw Error("Unsupported export");
  return json.books.map(sanitize);
}

export function exportText(books:Book[]){
  return JSON.stringify({format:"tolino-shelf/1",books:books.map(sanitize)},null,2);
}

// Only a numeric catalogue ID can become a link. Never accept URLs from search responses.
export function catalogue(data:unknown){
  if(!data||typeof data!=="object"||!("results" in data)||!Array.isArray(data.results))throw Error("Catalogue unavailable");
  const matches:{id:number;book:Book}[]=[];
  for(const entry of data.results.slice(0,8)){
    if(!entry||!Number.isSafeInteger(entry.id)||entry.id<1||!clean(entry.title))continue;
    const authors=Array.isArray(entry.authors)?entry.authors.map((author:{name?:unknown})=>clean(author?.name)).filter(Boolean).join(", "):undefined;
    matches.push({id:entry.id,book:sanitize({title:entry.title,authors})});
  }
  return matches;
}
