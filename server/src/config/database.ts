import { Pool, PoolClient, QueryResult } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const databaseUrl = process.env.DATABASE_URL?.trim();
const isSupabaseConnection =
    Boolean(databaseUrl?.includes('supabase.co')) ||
    Boolean(process.env.DB_HOST?.includes('supabase.co'));

// Database connection pool
const pool = new Pool(
    databaseUrl
        ? {
              connectionString: databaseUrl,
              max: 20,
              idleTimeoutMillis: 60000,
              connectionTimeoutMillis: 30000,
              ssl: isSupabaseConnection ? { rejectUnauthorized: false } : false,
          }
        : {
              host: process.env.DB_HOST || 'localhost',
              port: parseInt(process.env.DB_PORT || '5432'),
              database: process.env.DB_NAME || 'quote_automation',
              user: process.env.DB_USER || 'postgres',
              password: process.env.DB_PASSWORD,
              max: 20,
              idleTimeoutMillis: 60000,
              connectionTimeoutMillis: 30000,
              ssl: isSupabaseConnection ? { rejectUnauthorized: false } : false,
          }
);

// Test database connection
pool.on('connect', () => {
    console.log('✅ Database connected successfully');
});

pool.on('error', (err) => {
    console.error('❌ Unexpected database error:', err);
    process.exit(-1);
});

// Query helper with error handling
export const query = async (text: string, params?: any[]): Promise<QueryResult> => {
    const start = Date.now();
    try {
        const result = await pool.query(text, params);
        const duration = Date.now() - start;
        console.log('Executed query', { text, duration, rows: result.rowCount });
        return result;
    } catch (error) {
        console.error('Database query error:', error);
        throw error;
    }
};

// Transaction helper
export const transaction = async (callback: (client: PoolClient) => Promise<any>) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await callback(client);
        await client.query('COMMIT');
        return result;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

// Get a client from the pool for multiple queries
export const getClient = async (): Promise<PoolClient> => {
    return await pool.connect();
};

// Close all connections (for graceful shutdown)
export const closePool = async (): Promise<void> => {
    await pool.end();
    console.log('Database pool closed');
};

export default pool;
