import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "@apollo/server/standalone";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { initDb } from "./datasources/db.js";
import { taskResolvers } from "./resolvers/tasks.js";
import { authResolvers } from "./resolvers/auth.js";
import { buildContext, type AppContext } from "./context/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load .graphql schema files
const taskTypeDefs = readFileSync(
  resolve(__dirname, "schema", "tasks.graphql"),
  "utf-8"
);

const authTypeDefs = readFileSync(
  resolve(__dirname, "schema", "auth.graphql"),
  "utf-8"
);

// Merge resolvers
const resolvers = {
  Query: { ...taskResolvers.Query, ...authResolvers.Query },
  Mutation: { ...taskResolvers.Mutation, ...authResolvers.Mutation },
};

async function main() {
  // Ensure DB tables exist
  await initDb();
  console.log("✓ Database initialized");

  const server = new ApolloServer<AppContext>({
    typeDefs: [taskTypeDefs, authTypeDefs],
    resolvers,
  });

  const port = Number(process.env.PORT) || 4000;

  const { url } = await startStandaloneServer(server, {
    listen: { port },
    context: buildContext,
  });

  console.log(`🚀 GraphQL server ready at ${url}`);
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
