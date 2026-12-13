import test from "node:test";
import assert from "node:assert/strict";
import {importText,exportText,catalogue} from "./src/reader.ts";

const props='["doc_props"]={["title"]="Example",["authors"]="Writer"},';
const metadata=(s="")=>"-- test\nreturn {"+props+s+"}";

test("only book details and top-level progress survive",()=>{
  const text=metadata('["annotations"]={[1]={["text"]="private",["page"]=9,["percent_finished"]=0.86}},["path"]="/private",["percent_finished"]=0.25,["doc_pages"]=50,["last_page"]=13,');
  const books=importText(text);
  assert.deepEqual(books,[{title:"Example",authors:"Writer",percent:25,pages:50,page:13}]);
  const json=exportText(books);
  assert.equal(json.includes("private"),false);
  assert.deepEqual(importText(json),books);
});

test("no page interpolation and no invented progress",()=>{
  assert.deepEqual(importText(metadata('["percent_finished"]=0,["doc_pages"]=5'))[0],
    {title:"Example",authors:"Writer",pages:5,percent:0});
  assert.equal(importText(metadata())[0].percent,undefined);
});

test("reject expressions, duplicates, unknown format and impossible percentages",()=>{
  assert.throws(()=>importText(metadata()+" print(1)"));
  assert.throws(()=>importText(metadata('["page"]=2,["page"]=3')));
  assert.throws(()=>importText(metadata('["percent_finished"]=1.5')));
  assert.throws(()=>importText("{}"));
  assert.throws(()=>importText("return {}"));
  assert.throws(()=>importText('return {["nested"]='+ "{".repeat(90)));
});

test("filter catalogue data and arbitrary links",()=>{
  const results=[{id:5,title:"Example",authors:[{name:"Writer"}],url:"untrusted"},{id:"5",title:"Other"}];
  assert.deepEqual(catalogue({results}),[{id:5,book:{title:"Example",authors:"Writer"}}]);
  assert.throws(()=>catalogue({}));
});
