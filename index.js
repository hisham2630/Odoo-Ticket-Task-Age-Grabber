const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');
const XlsxPopulate = require('xlsx-populate');
const { wrapper } = require('axios-cookiejar-support');
const { CookieJar } = require('tough-cookie');

// ============================================
// CONFIGURATION - Modify these as needed
// ============================================
const CONFIG = {
    TICKET_COLUMN: 'A',      // Column where ticket numbers are located
    DURATION_COLUMN: 'F',    // Column where duration will be written
    HEADER_ROW: 1,           // Row number of the header (1-based)
};
// ============================================

// Configuration
const BASE_URL = 'https://odoo.halasat-ftth.iq';
const LOGIN_URL = `${BASE_URL}/web/login`;
const SEARCH_URL = `${BASE_URL}/web/dataset/search_read`;

/**
 * Extract ticket number from various formats
 * Examples: "229692-CRM-135475", "1646626-HD-284682", "Ticket 1646626-HD-284682 - حسن هادي جبار سلطان - PPPOE: 96418311943"
 */
function extractTicketNumber(ticketString) {
    const regex = /(\d+-(?:CRM|HD)-\d+)/;
    const match = ticketString.match(regex);
    return match ? match[1] : null;
}

/**
 * Fetch CSRF token from login page
 */
async function getCsrfToken(axiosInstance) {
    try {
        console.log('Fetching CSRF token...');
        const response = await axiosInstance.get(LOGIN_URL, {
            headers: {
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            }
        });
        
        const $ = cheerio.load(response.data);
        const csrfToken = $('input[name="csrf_token"]').val();
        
        if (!csrfToken) {
            throw new Error('CSRF token not found in the response');
        }
        
        console.log('CSRF token retrieved successfully');
        return csrfToken;
    } catch (error) {
        throw new Error(`Failed to get CSRF token: ${error.message}`);
    }
}

/**
 * Login to Odoo system
 */
async function login(axiosInstance, username, password, csrfToken) {
    try {
        console.log(`Logging in as ${username}...`);
        
        const params = new URLSearchParams();
        params.append('csrf_token', csrfToken);
        params.append('login', username);
        params.append('password', password);
        params.append('redirect', '');
        
        const response = await axiosInstance.post(LOGIN_URL, params.toString(), {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Referer': LOGIN_URL,
            },
            maxRedirects: 5,
            validateStatus: (status) => status >= 200 && status < 400
        });
        
        console.log('Login successful');
        return true;
    } catch (error) {
        console.error(`Login error details: Status ${error.response?.status}, Message: ${error.message}`);
        throw new Error(`Login failed: ${error.message}`);
    }
}

/**
 * Search for ticket and retrieve duration_as_string
 */
async function searchTicket(axiosInstance, ticketNumber) {
    try {
        console.log(`Searching for ticket: ${ticketNumber}...`);
        
        const payload = {
            id: 46,
            jsonrpc: "2.0",
            method: "call",
            params: {
                model: "project.task",
                domain: [
                    "&", ["stage_id", "=", 12],
                    "&", "&", "&",
                    ["is_fsm", "=", true],
                    ["display_project_id", "!=", false],
                    ["available_tasks_domain", "=", 1],
                    ["name", "ilike", ticketNumber]
                ],
                fields: [
                    "color", "priority", "stage_id", "user_ids", "partner_id", "sequence",
                    "is_closed", "partner_is_company", "displayed_image_id", "active",
                    "legend_blocked", "legend_normal", "legend_done", "activity_ids",
                    "activity_state", "rating_last_value", "rating_ids", "allow_subtasks",
                    "child_text", "is_private", "material_line_product_count", "task_type",
                    "task_category", "stages_closing_status", "progress", "remaining_hours",
                    "planned_hours", "allow_timesheets", "encode_uom_in_days", "name",
                    "worksheet_template_id", "project_id", "commercial_partner_id",
                    "partner_city", "email_from", "tag_ids", "display_timesheet_timer",
                    "timer_start", "timer_pause", "date_deadline", "ticket_diagnosis_id",
                    "sas_user_parent_id", "sas_user_district_id", "sas_user_type_id",
                    "duration_as_string", "activity_exception_decoration",
                    "activity_exception_icon", "kanban_state", "is_fsm",
                    "planned_date_begin", "fsm_done"
                ],
                limit: 80,
                sort: "planned_date_begin ASC",
                context: {
                    lang: "en_US",
                    tz: "Asia/Baghdad",
                    uid: 1247,
                    allowed_company_ids: [1],
                    fsm_mode: true,
                    show_address: true,
                    search_default_my_tasks: false,
                    search_default_planned_future: false,
                    search_default_planned_today: false,
                    fsm_task_kanban_whole_date: false,
                    search_default_groupby_planned_date_begin: false,
                    default_mode: "day",
                    default_scale: "day",
                    bin_size: true
                }
            }
        };
        
        const response = await axiosInstance.post(SEARCH_URL, payload, {
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json, text/javascript, */*; q=0.01',
                'X-Requested-With': 'XMLHttpRequest',
                'Referer': `${BASE_URL}/web`,
            }
        });
        
        if (response.data && response.data.result && response.data.result.records) {
            const records = response.data.result.records;
            if (records.length > 0) {
                const duration = records[0].duration_as_string;
                console.log(`Ticket found! Duration: ${duration}`);
                return duration;
            } else {
                console.log('Ticket not found');
                return null;
            }
        }
        
        return null;
    } catch (error) {
        console.error(`Search error: ${error.message}`);
        throw new Error(`Search failed: ${error.message}`);
    }
}

/**
 * Main function to retrieve ticket duration
 */
async function getTicketDuration(ticketInput) {
    // Extract ticket number from input
    const ticketNumber = extractTicketNumber(ticketInput);
    if (!ticketNumber) {
        console.error(`Invalid ticket format: ${ticketInput}`);
        return null;
    }
    
    console.log(`Extracted ticket number: ${ticketNumber}`);
    
    // Load credentials
    const credentialsData = JSON.parse(fs.readFileSync('./credentials.json', 'utf8'));
    const credentials = credentialsData.credentials;
    
    // Try each credential until ticket is found
    for (let i = 0; i < credentials.length; i++) {
        const cred = credentials[i];
        console.log(`\n--- Trying credential ${i + 1}/${credentials.length} ---`);
        
        try {
            // Create axios instance with cookie jar
            const jar = new CookieJar();
            const axiosInstance = wrapper(axios.create({
                jar,
                withCredentials: true,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.5',
                }
            }));
            
            // Get CSRF token
            const csrfToken = await getCsrfToken(axiosInstance);
            
            // Login
            await login(axiosInstance, cred.username, cred.password, csrfToken);
            
            // Search for ticket
            const duration = await searchTicket(axiosInstance, ticketNumber);
            
            if (duration) {
                console.log(`\n✓ SUCCESS: Ticket ${ticketNumber} found with duration: ${duration}`);
                return {
                    ticketNumber,
                    duration,
                    foundWithCredential: i + 1
                };
            }
            
            console.log(`Ticket not found with credential ${i + 1}`);
            
        } catch (error) {
            console.error(`Error with credential ${i + 1}: ${error.message}`);
        }
    }
    
    console.log(`\n✗ Ticket ${ticketNumber} not found with any credentials`);
    return null;
}

/**
 * Find all Excel files in the current directory
 */
function findExcelFiles() {
    const files = fs.readdirSync('.');
    return files.filter(file => {
        // Skip temporary Excel files (starting with ~$)
        if (file.startsWith('~$')) {
            return false;
        }
        const ext = path.extname(file).toLowerCase();
        return ext === '.xlsx' || ext === '.xls';
    });
}

/**
 * Convert column letter to number (A=1, B=2, etc.)
 */
function columnLetterToNumber(column) {
    let number = 0;
    for (let i = 0; i < column.length; i++) {
        number = number * 26 + (column.charCodeAt(i) - 'A'.charCodeAt(0) + 1);
    }
    return number;
}

/**
 * Process Excel file and update with ticket durations
 */
async function processExcelFile(filePath) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Processing file: ${filePath}`);
    console.log('='.repeat(60));
    
    // Read the workbook using xlsx-populate which perfectly preserves all Excel features
    const workbook = await XlsxPopulate.fromFileAsync(filePath);
    const sheet = workbook.sheet(0);
    
    const ticketCol = CONFIG.TICKET_COLUMN;
    const durationCol = CONFIG.DURATION_COLUMN;
    
    let processedCount = 0;
    let skippedCount = 0;
    let notFoundCount = 0;
    let errorCount = 0;
    
    // Load credentials
    const credentialsData = JSON.parse(fs.readFileSync('./credentials.json', 'utf8'));
    const credentials = credentialsData.credentials;
    
    // Create authenticated sessions for all credentials upfront
    console.log(`\nAuthenticating ${credentials.length} account(s)...`);
    const authenticatedSessions = [];
    
    for (let i = 0; i < credentials.length; i++) {
        const cred = credentials[i];
        try {
            console.log(`  [${i + 1}/${credentials.length}] Logging in as ${cred.username}...`);
            
            // Create axios instance with cookie jar
            const jar = new CookieJar();
            const axiosInstance = wrapper(axios.create({
                jar,
                withCredentials: true,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.5',
                }
            }));
            
            // Get CSRF token and login
            const csrfToken = await getCsrfToken(axiosInstance);
            await login(axiosInstance, cred.username, cred.password, csrfToken);
            
            authenticatedSessions.push({
                username: cred.username,
                axiosInstance: axiosInstance,
                index: i + 1
            });
            
            console.log(`  ✓ Successfully authenticated`);
        } catch (error) {
            console.error(`  ✗ Failed to authenticate: ${error.message}`);
        }
    }
    
    console.log(`\n✓ ${authenticatedSessions.length} session(s) ready\n`);
    
    if (authenticatedSessions.length === 0) {
        console.error('No authenticated sessions available. Cannot proceed.');
        return;
    }
    
    // Get the used range to iterate through rows
    const usedRange = sheet.usedRange();
    if (!usedRange) {
        console.log('No data found in worksheet');
        return;
    }
    
    const endRow = usedRange.endCell().rowNumber();
    
    // Collect rows that need processing
    const rowsToProcess = [];
    
    for (let rowNumber = CONFIG.HEADER_ROW + 1; rowNumber <= endRow; rowNumber++) {
        const ticketCell = sheet.cell(`${ticketCol}${rowNumber}`);
        const durationCell = sheet.cell(`${durationCol}${rowNumber}`);
        
        const ticketValue = ticketCell.value();
        const durationValue = durationCell.value();
        
        // Skip if no ticket number
        if (!ticketValue || ticketValue.toString().trim() === '') {
            continue;
        }
        
        // Skip if duration already exists
        if (durationValue && durationValue.toString().trim() !== '') {
            console.log(`\n[Row ${rowNumber}] Skipping ${ticketValue} - duration already exists: ${durationValue}`);
            skippedCount++;
            continue;
        }
        
        // Store row info for processing
        rowsToProcess.push({
            rowNumber: rowNumber,
            ticketValue: ticketValue.toString(),
            durationCell: durationCell
        });
    }
    
    // Now process rows that need ticket lookup
    for (const rowInfo of rowsToProcess) {
        const rowNumber = rowInfo.rowNumber;
        const ticketValue = rowInfo.ticketValue;
        const durationCell = rowInfo.durationCell;
        
        console.log(`\n[Row ${rowNumber}] Processing ticket: ${ticketValue}`);
        
        // Extract ticket number
        const ticketNumber = extractTicketNumber(ticketValue);
        if (!ticketNumber) {
            console.error(`  ✗ Invalid ticket format`);
            errorCount++;
            continue;
        }
        
        console.log(`  Extracted: ${ticketNumber}`);
        
        try {
            let duration = null;
            let foundWithSession = null;
            
            // Try each authenticated session until ticket is found
            for (const session of authenticatedSessions) {
                try {
                    console.log(`  Searching with account ${session.index}...`);
                    duration = await searchTicket(session.axiosInstance, ticketNumber);
                    
                    if (duration) {
                        foundWithSession = session.index;
                        break;
                    }
                } catch (error) {
                    console.error(`  Error with account ${session.index}: ${error.message}`);
                }
            }
            
            if (duration) {
                // Update the cell value - xlsx-populate automatically preserves ALL formatting
                durationCell.value(duration);
                
                console.log(`  ✓ Updated ${durationCol}${rowNumber} with duration: ${duration} (found with account ${foundWithSession})`);
                processedCount++;
            } else {
                console.log(`  ✗ Ticket not found in any account`);
                notFoundCount++;
            }
        } catch (error) {
            console.error(`  ✗ Error processing ticket: ${error.message}`);
            errorCount++;
        }
        
        // Small delay to avoid overwhelming the server
        await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    // Save the workbook - xlsx-populate preserves EVERYTHING (tables, filters, formatting, etc.)
    await workbook.toFileAsync(filePath);
    
    console.log(`\n${'='.repeat(60)}`);
    console.log(`File processing complete: ${filePath}`);
    console.log(`Processed: ${processedCount} | Skipped: ${skippedCount} | Not Found: ${notFoundCount} | Errors: ${errorCount}`);
    console.log('='.repeat(60));
}

/**
 * Process all Excel files in the current directory
 */
async function processAllExcelFiles() {
    const excelFiles = findExcelFiles();
    
    if (excelFiles.length === 0) {
        console.log('No Excel files found in the current directory.');
        return;
    }
    
    console.log(`Found ${excelFiles.length} Excel file(s):`);
    excelFiles.forEach((file, index) => {
        console.log(`  ${index + 1}. ${file}`);
    });
    
    for (const file of excelFiles) {
        await processExcelFile(file);
    }
    
    console.log('\n🎉 All Excel files processed!');
}

// Main execution
(async () => {
    console.log('=== Odoo Ticket Duration Grabber ===\n');
    
    // Get command line arguments (skip first 2 which are node and script path)
    const args = process.argv.slice(2);
    
    if (args.length > 0) {
        // Single ticket mode - process the ticket number provided as argument
        const testTicket = args[0];
        console.log(`Single ticket mode`);
        console.log(`Testing with ticket: ${testTicket}\n`);
        
        const result = await getTicketDuration(testTicket);
        
        if (result) {
            console.log('\n=== RESULT ===');
            console.log(`Ticket: ${result.ticketNumber}`);
            console.log(`Duration: ${result.duration}`);
            console.log(`Found with credential: ${result.foundWithCredential}`);
        } else {
            console.log('\n=== NO RESULT ===');
            console.log('Ticket not found or error occurred');
        }
    } else {
        // Excel processing mode - process all Excel files in current directory
        console.log(`Excel processing mode`);
        console.log(`Configuration:`);
        console.log(`  - Ticket Column: ${CONFIG.TICKET_COLUMN}`);
        console.log(`  - Duration Column: ${CONFIG.DURATION_COLUMN}`);
        console.log(`  - Header Row: ${CONFIG.HEADER_ROW}\n`);
        
        await processAllExcelFiles();
    }
})();
