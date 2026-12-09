import app from "./api/index.js";
import express from "express";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

const dist=resolve("dist");
if(existsSync(join(dist,"index.html"))){
  app.use(express.static(dist,{index:false}));
  app.get(/^(?!\/api(?:\/|$)).*/,(_req,res)=>res.sendFile(join(dist,"index.html")));
}
const port=Number(process.env.PORT)||10000;
if(!Number.isInteger(port)||port<1||port>65535)throw Error("Invalid PORT");
const server=app.listen(port,"0.0.0.0",()=>console.log(`Sugandh Virasat server listening on port ${port}`));
process.on("SIGTERM",()=>server.close(()=>process.exit(0)));
