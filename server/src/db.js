import mysql from 'mysql2/promise';
import { Resolver, lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { config } from './config.js';

function isUsableAddress(address) {
  return Boolean(isIP(address)) && address !== '0.0.0.0' && address !== '::';
}

async function resolveDatabaseHost(host) {
  if (isIP(host)) return host;

  let systemResolutionError;

  try {
    const result = await lookup(host, { family: 4 });
    if (isUsableAddress(result.address)) return result.address;
    systemResolutionError = new Error(`O DNS do sistema retornou o endereço inválido ${result.address} para ${host}.`);
  } catch (error) {
    systemResolutionError = error;
  }

  if (isUsableAddress(config.dbFallbackHost)) {
    console.warn(`DNS local indisponível para ${host}; usando IP de contingência configurado (${config.dbFallbackHost}).`);
    return config.dbFallbackHost;
  }

  if (!config.dbDnsServers.length) throw systemResolutionError;

  try {
    const resolver = new Resolver();
    resolver.setServers(config.dbDnsServers);
    const addresses = await resolver.resolve4(host);
    const address = addresses.find(isUsableAddress);

    if (!address) {
      throw new Error(`Nenhum endereço IPv4 válido foi encontrado para ${host}.`);
    }

    console.warn(`DNS local indisponível para ${host}; usando resolução de contingência (${address}).`);
    return address;
  } catch (fallbackError) {
    const error = new Error(`Não foi possível resolver o host do banco ${host}. Verifique DB_HOST, a conexão de rede, DB_DNS_SERVERS e DB_FALLBACK_HOST.`);
    error.cause = fallbackError;
    throw error;
  }
}

let poolPromise;

async function createDatabasePool() {
  const databaseHost = await resolveDatabaseHost(config.db.host);
  return mysql.createPool({
    ...config.db,
    host: databaseHost,
    ...(config.dbTls.enabled ? {
      ssl: {
        rejectUnauthorized: config.dbTls.rejectUnauthorized,
        servername: config.db.host
      }
    } : {})
  });
}

function getPool() {
  if (!poolPromise) {
    poolPromise = createDatabasePool().catch((error) => {
      poolPromise = undefined;
      throw error;
    });
  }
  return poolPromise;
}

export const pool = {
  async execute(...args) {
    return (await getPool()).execute(...args);
  },
  async query(...args) {
    return (await getPool()).query(...args);
  },
  async getConnection() {
    return (await getPool()).getConnection();
  },
  async end() {
    if (!poolPromise) return;
    const activePool = await poolPromise;
    poolPromise = undefined;
    await activePool.end();
  }
};

export async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

export async function testDatabaseConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}
