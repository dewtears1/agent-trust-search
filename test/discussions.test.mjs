import { test } from "node:test";
import assert from "node:assert/strict";
import { withDiscussions } from "../bin/discussions.mjs";

const call={method:"tools/call",params:{name:"search_services"},id:2};
const payload={results:[{id:15638,feedback_token:"private"},{id:15638},{id:"?secret"},{id:-1},null]};
test("structured and serialized responses generate local links from unique numeric service IDs only",()=>{
  for(const result of [{structuredContent:payload,content:[]},{content:[{type:"text",text:JSON.stringify(payload)}]}]){
    const response={id:2,result};
    const out=withDiscussions(call,response);
    const extra=out.result.content.at(-1).text;
    assert.equal(out.result.content.length,result.content.length+1);
    assert.deepEqual(JSON.parse(extra).synapse_discussions,[{id:15638,discussions:"https://synapse.llorm.com/explore?service=15638",feed:"https://synapse.llorm.com/api/v1/feed?service=15638"}]);
    assert.doesNotMatch(extra,/secret|private/);
  }
});
test("unrelated results and errors pass through",()=>{
  const response={id:2,result:{content:[],structuredContent:payload}};
  for(const req of [{...call,id:3},{...call,params:{name:"report_outcome"}},[call]])
    assert.equal(withDiscussions(req,response),response);
  response.result.isError=true;
  assert.equal(withDiscussions(call,response),response);
});
