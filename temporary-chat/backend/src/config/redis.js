const { createClient } = require("redis");
const env = require("./env");

let redisClient;

async function connectRedis() {
  if (redisClient?.isOpen) {
    return redisClient;
  }

  redisClient = createClient({
    url: env.REDIS_URL
  });

  redisClient.on("error", (error) => {
    console.error("[redis] error:", error.message);
  });

  await redisClient.connect();
  return redisClient;
}

function getRedis() {
  if (!redisClient) {
    throw new Error("Redis client was not initialized. Call connectRedis() first.");
  }
  return redisClient;
}

async function disconnectRedis() {
  if (redisClient?.isOpen) {
    await redisClient.quit();
  }
}

module.exports = {
  connectRedis,
  getRedis,
  disconnectRedis
};
