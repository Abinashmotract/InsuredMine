# InsuredMine – Complete API Guide & Explanation

## Table of Contents
1. [Project Overview](#project-overview)
2. [File Structure](#file-structure)
3. [MongoDB Collections](#mongodb-collections)
4. [How Each Component Works](#how-each-component-works)
5. [API Reference with cURL](#api-reference-with-curl)

---

## Project Overview

This is a Node.js/Express application that manages insurance data: agents, users, accounts, policy categories (LOB), carriers, and policies. It supports file uploads via worker threads, policy search, aggregation, CPU monitoring with auto-restart, and scheduled message insertion.

**Tech Stack:** Express, MongoDB (Mongoose), Worker Threads, Multer, XLSX, CSV-parse, node-cron

---

## File Structure

```
InsuredMine/
├── config/database.js      → MongoDB connection
├── models/                 → Mongoose schemas (Agent, User, Account, LOB, Carrier, Policy, etc.)
├── controllers/            → Business logic for upload, policy, scheduled message
├── routes/                 → Express route definitions
├── middleware/upload.js    → Multer config for file uploads
├── workers/                → Worker thread for processing XLSX/CSV
├── services/               → CPU monitor & message scheduler
├── sample-data/sample.csv → Sample data for upload testing
└── src/
    ├── app.js              → Express app setup
    ├── server.js           → Starts server, DB, CPU monitor, scheduler
    └── launcher.js         → Parent process that restarts server on exit (for CPU restart)
```

---

## MongoDB Collections

| Collection | Purpose | Key Fields |
|------------|---------|------------|
| **agents** | Insurance agents | `agentName` |
| **users** | Policyholders | `firstName`, `dob`, `address`, `phoneNumber`, `state`, `zipCode`, `email`, `gender`, `userType` |
| **accounts** | User accounts | `accountName` |
| **lobs** | Policy Category (Line of Business) | `categoryName` |
| **carriers** | Insurance companies | `companyName` |
| **policies** | Policy details | `policyNumber`, `policyStartDate`, `policyEndDate`, refs to LOB, Carrier, User |
| **scheduledmessages** | Pending scheduled inserts | `message`, `scheduledDay`, `scheduledTime`, `scheduledDateTime` |
| **messages** | Inserted messages (from scheduler) | `message`, `insertedAt` |

---

## How Each Component Works

### 1. File Upload (Worker Threads)
- **Flow:** Client uploads XLSX/CSV → Multer saves to `uploads/` → Controller spawns a Worker Thread → Worker parses file, creates/updates records in MongoDB → Worker sends result back → Controller responds to client.
- **Why Worker Threads:** Keeps CPU-heavy parsing off the main event loop, so the server stays responsive.
- **CSV/XLSX columns:** `agent_name`, `first_name`, `dob`, `address`, `phone_number`, `state`, `zip_code`, `email`, `gender`, `user_type`, `account_name`, `category_name`, `company_name`, `policy_number`, `policy_start_date`, `policy_end_date` (column names are normalized, so variations like `firstName` also work).

### 2. Search Policy by Username
- **Flow:** Query param `username` → Find users whose `firstName` matches (case-insensitive) → Find policies for those `userId`s → Return policies with populated User, LOB, Carrier.

### 3. Aggregated Policy by User
- **Flow:** MongoDB aggregation pipeline → Group policies by `userId` → Lookup User, LOB, Carrier → Return one document per user with an array of policies and `policyCount`.

### 4. CPU Monitor
- **Flow:** `os.cpus()` used every 2 seconds to compute system CPU usage. When it reaches 70%, the process calls `process.exit(1)`. The **launcher** (`src/launcher.js`) spawns the server as a child process; when the child exits, it respawns after 2 seconds.

### 5. Scheduled Message
- **Flow:** Client sends `message`, `day` (0–6), `time` (HH:MM). Server computes the next occurrence of that day+time and stores it in `scheduledDateTime`. A **cron job** runs every minute, finds records where `scheduledDateTime <= now`, inserts each message into the `messages` collection, and marks them as `inserted`.

---

## API Reference with cURL

### Prerequisites
- Server: `npm start` (default: `http://localhost:3000`)
- MongoDB running at `mongodb://localhost:27017/InsuredMine`

---

### 1. Health Check
Verify server is running.

```bash
curl -X GET http://localhost:3000/health
```

**Expected response:**
```json
{"status":"ok","timestamp":"2025-03-05T..."}
```

---

### 2. Upload XLSX/CSV
Upload a file for processing. Use `sample-data/sample.csv` or your own XLSX/CSV.

```bash
curl -X POST http://localhost:3000/api/upload \
  -F "file=@/home/motract/Documents/abinash/InsuredMine/sample-data/sample.csv"
```

For a local XLSX:
```bash
curl -X POST http://localhost:3000/api/upload \
  -F "file=@/path/to/your/file.xlsx"
```

**Expected response:**
```json
{
  "success": true,
  "message": "File processed successfully",
  "processed": 4,
  "total": 4,
  "errors": []
}
```

---

### 3. Search Policy by Username
Search by user first name (case-insensitive).

```bash
curl -X GET "http://localhost:3000/api/policy/search?username=Jane"
```

Other examples:
```bash
curl -X GET "http://localhost:3000/api/policy/search?username=Bob"
curl -X GET "http://localhost:3000/api/policy/search?username=Alice"
```

**Expected response:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "...",
      "policyNumber": "POL-001",
      "policyStartDate": "2024-01-01T00:00:00.000Z",
      "policyEndDate": "2025-01-01T00:00:00.000Z",
      "userId": {
        "firstName": "Jane",
        "email": "jane.doe@example.com",
        ...
      },
      "policyCategoryId": { "categoryName": "Auto" },
      "companyId": { "companyName": "State Farm" }
    }
  ]
}
```

---

### 4. Aggregated Policy by User
Get all policies grouped by user with counts.

```bash
curl -X GET http://localhost:3000/api/policy/aggregated
```

**Expected response:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "userId...",
      "user": {
        "firstName": "Jane",
        "email": "jane.doe@example.com",
        "dob": "1990-05-15T00:00:00.000Z",
        "address": "123 Main St",
        "phoneNumber": "555-1234",
        "state": "CA",
        "zipCode": "90210",
        "gender": "Female",
        "userType": "Individual"
      },
      "policies": [
        {
          "policyNumber": "POL-001",
          "policyStartDate": "2024-01-01T00:00:00.000Z",
          "policyEndDate": "2025-01-01T00:00:00.000Z",
          "category": "Auto",
          "carrier": "State Farm"
        }
      ],
      "policyCount": 2
    }
  ]
}
```

---

### 5. Create Scheduled Message
Schedule a message to be inserted at a specific day and time.

**Body params:**
- `message` (string) – Content to store
- `day` (number) – Day of week: 0=Sunday, 1=Monday, 2=Tuesday, 3=Wednesday, 4=Thursday, 5=Friday, 6=Saturday
- `time` (string) – Format: `HH:MM` or `HH:MM:SS`

Example: Insert at **Wednesday 3:00 PM**:

```bash
curl -X POST http://localhost:3000/api/scheduled-messages \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello, this is a scheduled message!", "day": 3, "time": "15:00"}'
```

Insert at **Sunday 10:30 AM**:
```bash
curl -X POST http://localhost:3000/api/scheduled-messages \
  -H "Content-Type: application/json" \
  -d '{"message": "Weekly reminder", "day": 0, "time": "10:30"}'
```

Insert at **Friday 9:15:30 AM** (with seconds):
```bash
curl -X POST http://localhost:3000/api/scheduled-messages \
  -H "Content-Type: application/json" \
  -d '{"message": "Friday alert", "day": 5, "time": "09:15:30"}'
```

**Expected response:**
```json
{
  "success": true,
  "message": "Scheduled message created. It will be inserted at the specified day and time.",
  "data": {
    "id": "...",
    "message": "Hello, this is a scheduled message!",
    "scheduledDay": 3,
    "scheduledTime": "15:00",
    "scheduledDateTime": "2025-03-05T15:00:00.000Z"
  }
}
```

---

## Quick Test Sequence

Run in order:

```bash
# 1. Check server
curl -X GET http://localhost:3000/health

# 2. Upload sample data
curl -X POST http://localhost:3000/api/upload \
  -F "file=@/home/motract/Documents/abinash/InsuredMine/sample-data/sample.csv"

# 3. Search by username
curl -X GET "http://localhost:3000/api/policy/search?username=Jane"

# 4. Get aggregated policies
curl -X GET http://localhost:3000/api/policy/aggregated

# 5. Schedule a message (adjust day/time for a near-future slot to test)
curl -X POST http://localhost:3000/api/scheduled-messages \
  -H "Content-Type: application/json" \
  -d '{"message": "Test scheduled msg", "day": 4, "time": "14:00"}'
```

---

## Day Reference for Scheduled Messages

| day | Day of Week |
|-----|-------------|
| 0   | Sunday      |
| 1   | Monday      |
| 2   | Tuesday     |
| 3   | Wednesday   |
| 4   | Thursday    |
| 5   | Friday      |
| 6   | Saturday    |
