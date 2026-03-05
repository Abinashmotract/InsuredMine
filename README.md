# InsuredMine - Node.js Technical Assessment

## Setup

```bash
npm install
```

Ensure MongoDB is running locally at `mongodb://localhost:27017/InsuredMine`.

## Run

```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

To run without the launcher (no auto-restart on CPU):
```bash
npm run start:direct
```

## API Endpoints

### Task 1

1. **Upload XLSX/CSV**
   - `POST /api/upload`
   - Body: `multipart/form-data` with `file` field (XLSX or CSV)
   - Processes file using worker threads and inserts into MongoDB collections

2. **Search Policy by Username**
   - `GET /api/policy/search?username=<first_name>`
   - Returns policy info for users matching the first name

3. **Aggregated Policy by User**
   - `GET /api/policy/aggregated`
   - Returns policies grouped by user with counts

### Task 2

1. **CPU Monitor**
   - Server monitors CPU usage every 2 seconds
   - When usage exceeds 70%, the server process exits
   - The launcher automatically restarts the server

2. **Scheduled Message**
   - `POST /api/scheduled-messages`
   - Body: `{ "message": "Hello", "day": 0, "time": "14:30" }`
   - `day`: 0=Sunday, 1=Monday, ..., 6=Saturday
   - `time`: HH:MM or HH:MM:SS format
   - Message is inserted into DB at the specified day and time

### Health Check
- `GET /health`

## Sample Data

Use `sample-data/sample.csv` for testing the upload API.

## MongoDB Collections

- **agents** - Agent Name
- **users** - first name, DOB, address, phone, state, zip, email, gender, userType
- **accounts** - Account Name
- **lobs** - Policy Category (category_name)
- **carriers** - Policy Carrier (company_name)
- **policies** - policy number, dates, category ID, company ID, user ID
- **messages** - Inserted scheduled messages
- **scheduledmessages** - Pending scheduled messages
# InsuredMine
