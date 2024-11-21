import { google, sheets_v4 } from 'googleapis';
const path = require('path');
let auth;

let sheets: sheets_v4.Sheets;
// Load the service account key
try {
  auth = new google.auth.GoogleAuth({
    credentials: {
      private_key: process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY!,
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_CLIENT_EMAIL,
      project_id: process.env.GOOGLE_SERVICE_ACCOUNT_PROJECT_ID,
      client_id: process.env.GOOGLE_SERVICE_ACCOUNT_CLIENT_ID,
      universe_domain: 'googleapis.com',
      token_url: 'https://oauth2.googleapis.com/token',
      type: 'service_account',
    },

    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
} catch (error: any) {
  console.error('Error loading service account key:', error.message);
}
// Sheets API client
sheets = google.sheets({ version: 'v4', auth });

// Function to read from a Google Sheet
export async function readSheet(spreadsheetId: string, range: string) {
  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range,
    });
    return response.data.values;
  } catch (error: any) {
    console.error('Error reading sheet:', error.message);
    throw error;
  }
}

export const hasAccess = async (): Promise<boolean> => {
  try {
    // Read from the sheet
    const data = await readSheet(process.env.SPREAD_SHEET_ID!, 'Sheet1!A1');
    return data?.[0]?.[0] === 'TRUE';
  } catch (error) {
    console.error('Error:', error);
    return false;
  }
};
