import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import { mkdir, access } from "node:fs/promises";
import path from "node:path";
const dbPath = path.resolve(".local/mongo-data");
await mkdir(dbPath, { recursive: true });
const candidate = path.resolve(
  ".local/mongodb-binary",
  process.platform === "win32" ? "mongod.exe" : "mongod",
);
const systemBinary =
  process.env.MONGOMS_SYSTEM_BINARY ||
  (await access(candidate).then(
    () => candidate,
    () => undefined,
  ));
const server = await MongoMemoryReplSet.create({
  binary: { systemBinary, version: "8.0.16" },
  instanceOpts: [{ port: 27018, dbPath }],
  replSet: {
    name: "rs0",
    count: 1,
    ip: "127.0.0.1",
    storageEngine: "wiredTiger",
  },
});
console.log("Development MongoDB ready at " + server.getUri());
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, async () => {
    await server.stop({ doCleanup: false });
    process.exit(0);
  });
