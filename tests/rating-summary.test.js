import test from "node:test";
import assert from "node:assert/strict";
import {ratingSummary,reviewPipeline} from "../api/customer-reviews.js";
test("ratings cover every approved review, even beyond 50",()=>{
 assert.deepEqual(ratingSummary([]),{count:0,average:null,distribution:[0,0,0,0,0]});
 assert.deepEqual(ratingSummary([{_id:5,count:50},{_id:1,count:10}]),{count:60,average:4.3,distribution:[10,0,0,0,50]});
 const pipeline=reviewPipeline("TEST-ROSE",10);
 assert.equal(pipeline[0].$match.status,"approved");
 assert.equal(pipeline[0].$match.code,"TEST-ROSE");
 assert.deepEqual(pipeline.at(-1).$facet.items,[{$skip:10},{$limit:10}]);
});
