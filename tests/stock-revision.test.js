import test from "node:test";
import assert from "node:assert/strict";
import {matchesStockRevision} from "../api/stock-revision.js";

const when="2026-12-12T06:00:00.000Z";
test("stock edits accept the exact revision read when opening the form",()=>{
 assert.equal(matchesStockRevision({updatedAt:new Date(when)},when),true);
 assert.equal(matchesStockRevision({updatedAt:when},when),true);
 assert.equal(matchesStockRevision({},null),true);
});
test("stock edits reject changes since opening the editor",()=>{
 assert.equal(matchesStockRevision({updatedAt:new Date("2026-12-12T06:05:00.000Z")},when),false);
 assert.equal(matchesStockRevision({updatedAt:when},null),false);
 assert.equal(matchesStockRevision({},when),false);
});
test("missing and invalid stock revisions are never accepted",()=>{
 for(const revision of [undefined,"today","2026-12-12",42,"2026-12-12T06:00:00Z"]){
  assert.equal(matchesStockRevision({updatedAt:new Date(when)},revision),false,String(revision));
 }
});
