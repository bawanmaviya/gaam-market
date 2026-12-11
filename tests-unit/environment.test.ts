import { test } from "node:test";
import assert from "node:assert/strict";
import { env } from "../src/server/environment";
const local = { APP_ORIGIN:"http://localhost:3000", MONGODB_URI:"mongodb://127.0.0.1:27018", MONGODB_DB:"gaam_market" };
const cloud = { ...local, APP_ORIGIN:"https://preview.example", MONGODB_URI:"mongodb+srv://cluster.example", MONGODB_DB:"gaam_market_dev" };
test("local database and empty optional providers are valid",()=>assert.equal(env({...local, SES_FROM_EMAIL:""}).SES_FROM_EMAIL,undefined));
test("Atlas development accepts the dedicated database",()=>assert.equal(env(cloud).MONGODB_DB,"gaam_market_dev"));
test("preview refuses the production database",()=>assert.throws(()=>env({...cloud, VERCEL:"1", VERCEL_ENV:"preview", MONGODB_DB:"gaam_market_prod"})));
test("hosted production requires its own cloud database and HTTPS",()=>{
 assert.doesNotThrow(()=>env({...cloud, VERCEL:"1", VERCEL_ENV:"production", MONGODB_DB:"gaam_market_prod"}));
 assert.throws(()=>env({...local,VERCEL:"1",VERCEL_ENV:"production"}));
});
test("the stable staging deployment requires the preview database", () => {
  const hosted = { ...cloud, VERCEL: "1", VERCEL_ENV: "production", MONGODB_DB: "gaam_market_preview" };
  assert.throws(() => env(hosted));
  assert.doesNotThrow(() => env({ ...hosted, APP_DATA_ENV: "staging" }));
  assert.throws(() => env({ ...hosted, APP_DATA_ENV: "staging", MONGODB_DB: "gaam_market_prod" }));
});
test("configuration errors omit private values",()=>assert.throws(()=>env({...local,MONGODB_URI:"invalid-private-value"}),e=>e instanceof Error && e.message.includes("MONGODB_URI")&&!e.message.includes("invalid-private-value")));
