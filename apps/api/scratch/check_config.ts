import 'dotenv/config';

async function main() {
  const url = 'http://localhost:4000/api/sys/config/public';
  console.log(`Sending GET request to ${url}...`);
  try {
    const response = await fetch(url);
    const data = await response.json();
    console.log('Response public config data:');
    console.log(JSON.stringify(data, null, 2));
  } catch (error: any) {
    console.error('Failed to get public config:', error.message);
  }
}

main();
