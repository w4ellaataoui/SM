import { google, sheets_v4 } from 'googleapis';
const path = require('path');
let auth;

let sheets: sheets_v4.Sheets;
// Load the service account key
try {
  auth = new google.auth.GoogleAuth({
    credentials: {
      private_key:
        '-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQDHRvNt4wDf52qN\nn83ElnEnYTVB0vPq7LanBXnBZ5SP+P/6T9DYCZ02ug05EB4DmjL73jilUYSnL+Ue\n2+naV/afdh9ALAC/QlFAcVYMjmfl2E6Fas+kqFl3BsgMe5vTYDI7yS43cKmy86so\ntNQLyW63fMVCuYip5tYScMZHPfC6ksj/FVnO4SemnTculihbkngB9S83YNq2Vp+k\nRznELSawTlU9txCIXs8rHiVCuTG/A77Hyvin1bYlPG1lcHU7BUoSp1WWbz7wYeGA\nghEmrb+b8zht0uMrh30mGKFGCydKODtYPL7S3KtsjFkFXhjiOc5bnkJs5u3p1p6r\nfkxG2W+RAgMBAAECggEAALg2N+rpk9iaOnJkIMYM5aaOXCAjiD38R3YEjPwV0P95\nVMFpIJj7Fv/zSfkcYDwN2/ne/5fTA3O8kp2ak1K25Ded7Svx577ltYNQDntzXBgP\n6blR3SDl5WeVagtTOKwgmk8qA88ifO/80C8qk3O4ThQDaVZR33bJX8348h5pSiv5\nlH9FtuKy4owugwSmdmVkP5ScwcBvmbnSKc29gV9Mf5E1U9GsUBRVNo0lVRwvfo7B\nT0GD1rxyH/aYVEuDNVZQ1Kejvd3gKE9fc6wcF5hUVVldik0uYlgP0PJYZh5O+FGj\ntnOqtGBtoIFSCQnh9DQaQ1Cag+fHSve2+aEZtGCBgQKBgQD4IJ/4d+aMGpKUXx9x\nXi5x81H8IQvebz55JAeD6MAwGQb9VV7/ACpCLHLXVxZZo5X2Ui7cmXRNtsz6Of+c\nCNI+ZA0hwvrS2wzQqCEMedZM19Vdd4XwXpWjQcdbt2N8nGNlHadiMESwScFmXraT\n4vnebl366Fr7JvNV6qIA9Ii68QKBgQDNmYwjj/lJjZeUeidHrhfD4hx6r1sKfXvm\npm5u01ypEKVM88GPcmmQvnTotv0c3FzH2j3W4EKC+pxZ69eBJACP2gNocnSqn/tf\n351ByjAtLXtitJ07JLwFsbuBhsAE3mR2Ebb/crCkLgvBh20O4hbP8RLQBugCLj6z\nh7c1Ae2+oQKBgDJ9sQ/Glkt8PMekc6mGGL1nXg+ISfoBeRz9j+nvuuwOq7VxYdtS\nFUdR9CyNtCaZezKclpydPWVzBVMF6lW+FcpMYb+1BYVSvdDX5aG8STdp1Cko4UCA\nfsKx5/dp4fzBdhhlaGI6oD+fQpOqQkzlqyLwIn+kOJ9S1cFt9XlsSUaBAoGBAJg3\ny2p06KLNQuF5wuUt/ohXOrCWbXgJyZbNt8szj1HYchnUCoVytrekWpgFCsa4W7TX\nXptc88FXXDSzCJ2jEwtt5MIKo1fEFG859orD8AEywDwm7pXgL5ijquhN5JJ2OLi1\nit/7gM49DRUed97iAvO3Ty9XPaSHqoJuw3RqViOhAoGAUYwx0MEQuWOczYGvGbM3\nw83Kh/K0lccKiQSBDvLoSd3FVESn/CACEF+zS6Y5tEDquudYHIehb0IdOegc+RMA\nDeRBRMiUigaU8p9Tdp/hPsN3Prg/PCS2vaWGj8OKD+30qCJoRy1qihyl0h5uWQ+Q\np0U+afn4B6giIaWCPS06JHw=\n-----END PRIVATE KEY-----\n',
      client_email: 'admin-789@semaine-bloquee.iam.gserviceaccount.com',
      project_id: 'semaine-bloquee',
      client_id: '103114221061956495087',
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
export async function readSheet(range: string) {
  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: '156p0BW3hSvwBRXYGpKCKTALTTFYxH8cAgRsnyY97abE',
      range,
    });
    return response.data.values;
  } catch (error: any) {
    console.error('Error reading sheet:', error.message);
    throw error;
  }
}

//for demo purposes
export const hasAccess = async (): Promise<boolean> => {
  try {
    // Read from the sheet
    const data = await readSheet('Sheet1!A1');
    return data?.[0]?.[0] === 'TRUE';
  } catch (error) {
    console.error('Error:', error);
    return false;
  }
};
