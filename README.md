# Odoo Ticket Task Age Grabber

A Node.js script that automatically retrieves ticket duration data from the Odoo system and populates Excel files with complete formatting preservation.

## Features

✅ **Dual Mode Operation**:
- **Excel Mode**: Automatically processes all Excel files in the directory
- **Single Ticket Mode**: Process individual tickets via command-line argument

✅ **Smart Processing**:
- Skips tickets that already have duration values
- Tries multiple credentials automatically
- Extracts ticket numbers from various formats
- Handles authentication and session management
- Authenticates once per file (not per ticket) for maximum efficiency

✅ **Perfect Excel Preservation**:
- Preserves ALL formatting (colors, fonts, borders, alignment)
- Maintains Excel Tables and AutoFilters
- Keeps conditional formatting intact
- Preserves data validation and merged cells
- Maintains column widths and row heights

✅ **Configurable Columns**:
- Easy configuration for ticket and duration columns
- Customizable header row

## Installation

1. Clone the repository:
```bash
git clone https://github.com/hisham2630/Odoo-Ticket-Task-Age-Grabber.git
cd "Odoo-Ticket-Task-Age-Grabber"
```

2. Install dependencies:
```bash
npm install
```

3. Configure credentials:
   - Copy `credentials.example.json` to `credentials.json`
   - Update with your actual Odoo credentials:

```json
{
  "credentials": [
    {
      "username": "your-email@example.com",
      "password": "your-password"
    }
  ]
}
```

## Configuration

Edit the configuration at the top of `index.js`:

```javascript
const CONFIG = {
    TICKET_COLUMN: 'A',      // Column where ticket numbers are located
    DURATION_COLUMN: 'F',    // Column where duration will be written
    HEADER_ROW: 1,           // Row number of the header (1-based)
};
```

## Usage

### Excel Processing Mode (Default)

Process all Excel files in the current directory:

**Option 1: Using Batch File (Windows - Easiest)**
```bash
Double-click run.bat
```
The batch file will:
- Run the Excel processing automatically
- Keep the command window open when finished
- Allow you to read all the logs
- Wait for you to press any key before closing

**Option 2: Using npm**
```bash
npm start
```

**Option 3: Using Node directly**
```bash
node index.js
```

**What it does**:
- Finds all `.xlsx` and `.xls` files in the directory
- Authenticates once with each credential
- Reads ticket numbers from Column A (configurable)
- Skips rows that already have duration values in Column F
- Searches for each ticket across all credentials
- Writes duration to Column F
- Saves the updated Excel file with ALL formatting preserved

### Single Ticket Mode

Process a specific ticket number:

```bash
node index.js 229692-CRM-135475
```

**Output**:
```
=== RESULT ===
Ticket: 229692-CRM-135475
Duration: 0d 1h 39m
Found with credential: 2
```

## Ticket Number Formats

The script can extract ticket numbers from various formats:

- `229692-CRM-135475`
- `1646626-HD-284682`
- `Ticket 1646626-HD-284682 - حسن هادي جبار سلطان - PPPOE: 96418311943`

## Excel File Requirements

Your Excel file should have:
- **Column A**: Ticket numbers (or configure via `CONFIG.TICKET_COLUMN`)
- **Column F**: Duration (will be filled by the script, or configure via `CONFIG.DURATION_COLUMN`)
- **Row 1**: Header row (or configure via `CONFIG.HEADER_ROW`)

Example:

| A (Ticket Number) | B | C | D | E | F (Duration) |
|-------------------|---|---|---|---|--------------|
| 229692-CRM-135475 | ... | ... | ... | ... | |
| 1646347-HD-284871 | ... | ... | ... | ... | |

After processing:

| A (Ticket Number) | B | C | D | E | F (Duration) |
|-------------------|---|---|---|---|--------------|
| 229692-CRM-135475 | ... | ... | ... | ... | 0d 1h 39m |
| 1646347-HD-284871 | ... | ... | ... | ... | 0d 0h 12m |

## Multiple Credentials

The script supports multiple credentials. It will authenticate with all credentials at the start, then try each one in order until the ticket is found:

```json
{
  "credentials": [
    {
      "username": "user1@example.com",
      "password": "password1"
    },
    {
      "username": "user2@example.com",
      "password": "password2"
    },
    {
      "username": "user3@example.com",
      "password": "password3"
    }
  ]
}
```

## Performance Optimization

- ✅ **Single Authentication**: Logs in only once per credential per file (not per ticket)
- ✅ **Session Reuse**: Reuses authenticated sessions for all tickets
- ✅ **Smart Delays**: 500ms delay between tickets to avoid server overload
- ✅ **Efficient Skipping**: Quickly skips tickets that already have duration values

## Output Statistics

After processing, you'll see a summary:

```
============================================================
File processing complete: tickets.xlsx
Processed: 15 | Skipped: 106 | Not Found: 1 | Errors: 0
============================================================
```

- **Processed**: Successfully retrieved and updated duration
- **Skipped**: Already had duration value
- **Not Found**: Ticket not found in any account
- **Errors**: Errors occurred during processing

## Excel Formatting Preservation

The script uses **xlsx-populate** library which provides perfect preservation of:
- ✅ Cell colors and backgrounds
- ✅ Font styles, sizes, and colors
- ✅ Borders and cell borders
- ✅ Alignment (left, center, right, vertical)
- ✅ Number formats
- ✅ Conditional formatting
- ✅ Data validation
- ✅ **Excel Tables and AutoFilters** (important!)
- ✅ Merged cells
- ✅ Column widths and row heights
- ✅ All other Excel styling

## Notes

- The script automatically skips temporary Excel files (starting with `~$`)
- A 500ms delay is added between ticket requests to avoid overwhelming the server
- The script maintains proper session management with cookies
- All Excel files in the directory will be processed unless a ticket number is provided
- Excel formatting, tables, and autofilters are completely preserved

## Error Handling

If a ticket is not found with any credentials, it will be logged but won't stop the processing of other tickets.

## Dependencies

- `axios`: HTTP client for API requests
- `axios-cookiejar-support`: Cookie jar support for axios
- `cheerio`: HTML parsing for CSRF token extraction
- `tough-cookie`: Cookie jar implementation
- `xlsx-populate`: Excel file reading/writing with perfect formatting preservation

## Requirements

- Node.js version >= 18.0.0
- Network access to Odoo system at `https://odoo.halasat-ftth.iq`

## Troubleshooting

### Excel file shows "We found a problem with some content"

This issue has been resolved by switching to `xlsx-populate` library, which properly preserves Excel Tables and AutoFilters.

### Tickets not being found

- Verify your credentials in `credentials.json` are correct
- Ensure the ticket exists in the Odoo system
- Check that the ticket is in the "Done" stage (stage_id = 12)
- Try the single ticket mode to debug: `node index.js TICKET-NUMBER`

### Authentication failures

- Verify network connectivity to the Odoo system
- Check if your credentials have the necessary permissions
- Ensure your account has access to the Field Service module

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
