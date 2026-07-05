import mysql from 'mysql2/promise';
import { loadEnvConfig } from '@next/env';

// Load environment variables from .env.local
loadEnvConfig(process.cwd());

const regions = ['North America', 'Europe', 'Asia-Pacific', 'Latin America'];
const categories = ['Electronics', 'Apparel', 'Home & Kitchen', 'Office Supplies'];
const representatives = ['Alice', 'Bob', 'Charlie', 'Diana', 'Ethan'];

// Generate a random date within the last 12 months
function randomDate(start: Date, end: Date) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

async function seed() {
  console.log('Starting database seeding...');
  
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = parseInt(process.env.DB_PORT || '3306', 10);
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'sales_dashboard';

  console.log(`Connecting to MySQL at ${host}:${port} as ${user}...`);
  
  let connection;
  try {
    connection = await mysql.createConnection({
      host,
      port,
      user,
      password,
    });
  } catch (error: any) {
    console.error('Failed to connect to MySQL server. Please verify your credentials in .env.local.');
    console.error(error.message);
    process.exit(1);
  }

  try {
    // Create database
    console.log(`Creating database "${dbName}" if it doesn't exist...`);
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await connection.query(`USE \`${dbName}\``);

    // Create table
    console.log('Creating table "sales_transactions" if it doesn\'t exist...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS \`sales_transactions\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`transaction_date\` DATETIME NOT NULL,
        \`region\` VARCHAR(50) NOT NULL,
        \`product_category\` VARCHAR(50) NOT NULL,
        \`sales_representative\` VARCHAR(100) NOT NULL,
        \`sales_amount\` DECIMAL(10,2) NOT NULL,
        \`profit\` DECIMAL(10,2) NOT NULL,
        \`quantity\` INT NOT NULL
      )
    `);

    // Clean existing transactions
    console.log('Clearing old data from "sales_transactions"...');
    await connection.query('TRUNCATE TABLE `sales_transactions`');

    // Generate transactions
    console.log('Generating 1,000 sales transactions...');
    const records = [];
    const now = new Date();
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(now.getFullYear() - 1);

    for (let i = 0; i < 1000; i++) {
      const date = randomDate(oneYearAgo, now);
      const formattedDate = date.toISOString().slice(0, 19).replace('T', ' ');
      
      const region = regions[Math.floor(Math.random() * regions.length)];
      const category = categories[Math.floor(Math.random() * categories.length)];
      const rep = representatives[Math.floor(Math.random() * representatives.length)];
      
      // Determine base sales amount based on category to make it realistic
      let baseAmount = 50;
      if (category === 'Electronics') baseAmount = 450;
      else if (category === 'Home & Kitchen') baseAmount = 150;
      else if (category === 'Apparel') baseAmount = 80;
      
      const salesAmount = parseFloat((baseAmount * (0.4 + Math.random() * 1.6)).toFixed(2));
      const margin = 0.15 + Math.random() * 0.35; // 15% to 50% margin
      const profit = parseFloat((salesAmount * margin).toFixed(2));
      const quantity = Math.floor(Math.random() * 8) + 1;

      records.push([
        formattedDate,
        region,
        category,
        rep,
        salesAmount,
        profit,
        quantity
      ]);
    }

    // Batch insert for performance
    console.log('Inserting records into the database...');
    const insertQuery = `
      INSERT INTO \`sales_transactions\` 
      (\`transaction_date\`, \`region\`, \`product_category\`, \`sales_representative\`, \`sales_amount\`, \`profit\`, \`quantity\`) 
      VALUES ?
    `;
    await connection.query(insertQuery, [records]);

    console.log('Database seeding completed successfully!');
  } catch (error: any) {
    console.error('Error seeding database:', error);
  } finally {
    await connection.end();
  }
}

seed();
