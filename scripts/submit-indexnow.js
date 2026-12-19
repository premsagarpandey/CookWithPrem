const fs = require('fs');
const path = require('path');

const HOST = 'cook-with-prem.vercel.app';
const INDEXNOW_KEY = '3519d2df8b12922cb49c49d076aae689';
const KEY_LOCATION = `https://${HOST}/${INDEXNOW_KEY}.txt`;
const SITEMAP_PATH = path.resolve(__dirname, '..', 'frontend', 'sitemap.xml');

async function main() {
    const keyFilePath = path.resolve(__dirname, '..', 'frontend', `${INDEXNOW_KEY}.txt`);
    if (!fs.existsSync(keyFilePath)) {
        throw new Error(`Missing IndexNow key file: ${keyFilePath}`);
    }

    const sitemapXml = fs.readFileSync(SITEMAP_PATH, 'utf8');
    const urlList = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1].trim());
    if (urlList.length === 0) {
        throw new Error('No <loc> URLs found in sitemap.xml');
    }

    // Verify keyLocation is live before submitting
    const keyCheck = await fetch(KEY_LOCATION);
    const keyText = (await keyCheck.text()).trim();
    if (!keyCheck.ok || keyText !== INDEXNOW_KEY) {
        throw new Error(`Live keyLocation check failed (${keyCheck.status}): ${KEY_LOCATION}`);
    }
    console.log(`Verified live IndexNow key at ${KEY_LOCATION}`);

    const payload = {
        host: HOST,
        key: INDEXNOW_KEY,
        keyLocation: KEY_LOCATION,
        urlList
    };

    const res = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(payload)
    });

    const respText = await res.text();
    console.log(`IndexNow submission HTTP ${res.status} (${urlList.length} URLs submitted)`);
    if (respText) console.log('Response body:', respText);
    if (!res.ok) {
        process.exitCode = 1;
    }
}

main().catch(err => {
    console.error(err.message);
    process.exit(1);
});
