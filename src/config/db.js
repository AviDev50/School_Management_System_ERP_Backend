import mysql from 'mysql2';
import dotenv from 'dotenv';
dotenv.config();


console.log('Creating database pool...');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
	
  // for connection alive
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,  // 10 seconds
  maxIdle: 10,  // Maximum idle connections
  
  // for connection reuse
  idleTimeout: 60000,  // 60 seconds - idle connection timeout
  connectTimeout: 10000  // 10 seconds - new connection timeout
});

// Test connection immediately
const testConnection = async () => {
  try {
    const connection = await pool.promise().getConnection();
    console.log('✅ Database connected successfully');
    console.log('   Host:', process.env.DB_HOST);
    console.log('   Database:', process.env.DB_NAME);
    connection.release();
  } catch (error) {
    console.error('❌ Database connection failed:');
    console.error('   Error:', error.message);
    console.error('   Code:', error.code);
    console.error('   Host:', process.env.DB_HOST);
    console.error('   Database:', process.env.DB_NAME);
  }
};

testConnection();

export default pool.promise();