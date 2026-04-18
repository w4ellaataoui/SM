const crypto = require('crypto');
const aws4 = require('aws4');
const https = require('https');

import { exec } from 'child_process';
import fs from 'fs';
import path from 'path';
/* eslint import/prefer-default-export: off */
import { URL } from 'url';
import dayjs from 'dayjs';
import { getSchoolLicence } from './sanity';

export const PW = 'Mdv123Mdv!';
export function resolveHtmlPath(htmlFileName: string) {
  if (process.env.NODE_ENV === 'development') {
    const port = process.env.PORT || 1212;
    const url = new URL(`http://localhost:${port}`);
    url.pathname = htmlFileName;
    return url.href;
  }
  return `file://${path.resolve(__dirname, '../renderer/', htmlFileName)}`;
}

// Custom RTL sorting function
export function customRTLCompareExams(a: any, b: any) {
  const reversedA = a.Class.name.split('').reverse().join('');
  const reversedB = b.Class.name.split('').reverse().join('');
  if (reversedA < reversedB) return -1;
  if (reversedA > reversedB) return 1;
  return 0;
}

export function setEnvVariable(key: string, value: string) {
  // Format value to escape special characters, especially for keys like private keys
  const formattedValue = value.replace(/"/g, '\\"'); // Escape double quotes
  const command = `setx ${key} "${formattedValue}" /M`; // `/M` makes it a system-wide variable

  exec(command, (error, stdout, stderr) => {
    if (error) {
      console.error(
        `Error setting environment variable ${key}:`,
        error.message,
      );
      return;
    }
    if (stderr) {
      console.error(`Error setting environment variable ${key}:`, stderr);
      return;
    }
    console.log(`Successfully set environment variable ${key}.`);
  });
}

export const checkLicence = async (licence: string, ignoreCache?: boolean) => {
  try {
    const licencePath = path.join(process.cwd(), 'licence.sm');
    let storedLicence = null;
    if (fs.existsSync(licencePath) && !ignoreCache) {
      storedLicence = readProtectedFile(licencePath, PW);
    }
    const school =
      storedLicence && !ignoreCache
        ? storedLicence
        : await getSchoolLicence(licence);
    const serviceDate =
      !ignoreCache && storedLicence && school?.serviceDate
        ? school.serviceDate
        : await today();
    const now = dayjs.utc(serviceDate as string);
    const isValid = !!school && dayjs(school.expiryDate).isAfter(now, 'day');
    const expiryDate = school?.expiryDate;
    if (!storedLicence || ignoreCache)
      cacheLicence(isValid, expiryDate, serviceDate);
    return {
      isValid,
      expiryDate,
      macAddress:school?.macAddress
    };
  } catch (error: any) {
    throw new Error(
      error.message.includes('getaddrinfo') ? 'خطأ في الشبكة' : '',
    );
  }
};

export function cacheLicence(
  isValid: boolean,
  expiryDate: string,
  serviceDate: string,
) {
  const licencePath = path.join(process.cwd(), 'licence.sm');
  const licenceData = JSON.stringify({ isValid, expiryDate, serviceDate });
  const encryptedLicence = encryptFile(licenceData, PW);
  fs.writeFileSync(licencePath, encryptedLicence);
}
// Function to encrypt the file content
function encryptFile(content: string, password: string) {
  const cipher = crypto.createCipher('aes-256-cbc', password);
  let encrypted = cipher.update(content, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return encrypted;
}

// Function to decrypt the file content
function decryptFile(encryptedContent: string, password: string) {
  const decipher = crypto.createDecipher('aes-256-cbc', password);
  let decrypted = decipher.update(encryptedContent, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}
// Function to read a password-protected file
function readProtectedFile(filePath: string, password: string) {
  try {
    const encryptedData = fs.readFileSync(filePath, 'utf8');
    const decryptedData = decryptFile(encryptedData, password);
    return JSON.parse(decryptedData);
  } catch (err: any) {
    console.error('Failed to decrypt the file:', err.message);
    return null;
  }
}
export function removeCachedLicence() {
  const licencePath = path.join(process.cwd(), 'licence.sm');
  if (fs.existsSync(licencePath)) {
    fs.unlinkSync(licencePath);
  }
}

// Replace with your Lambda URL and AWS credentials
const lambdaUrl =
  'https://6y8m2qv4ek.execute-api.eu-north-1.amazonaws.com/default/today';

const awsRegion = 'eu-north-1';
const awsAccessKey = 'AKIA5V6I7AASUBMGE6XX';
const awsSecretKey = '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';

async function today(): Promise<string> {
  // Prepare the request details
  const options = {
    host: new URL(lambdaUrl).hostname,
    path: new URL(lambdaUrl).pathname,
    region: awsRegion,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
  };
  // Sign the request using aws4
  const signedReq = aws4.sign(options, {
    accessKeyId: awsAccessKey,
    secretAccessKey: awsSecretKey,
  });
  // Send the request
  return new Promise((resolve, reject) => {
    const req = https.request(signedReq, (res: any) => {
      let data = Buffer.from('');
      res.on('data', (chunk: any) => {
        data = Buffer.concat([data, chunk]);
      });
      res.on('end', () => {
        resolve(data.toString('utf8'));
      });
    });

    req.on('error', (err: any) => {
      reject(err);
    });

    // Write the payload to the request body
    req.end();
  });
}
