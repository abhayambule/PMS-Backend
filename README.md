# PMS Backend

This is the backend for my performance management system. It uses Node.js, Express, and PostgreSQL.

## Database Schema

![Database schema](database-schema.png)

## make sure you have installed

- Node.js and npm
- PostgreSQL

## Run the Project

Run these commands from the project folder.

1. Install dependencies:

   ```powershell
   npm install
   ```

2. Create a PostgreSQL database.
   Open PostgreSQL or pgAdmin and create a database named:

   ```sql
   CREATE DATABASE pms_backend;
   ```

3. Create a `.env` file in the project folder and add database details:

   ```dotenv
   DB_USER=postgres
   DB_PASSWORD=your_postgres_password
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=pms_backend
   JWT_SECRET=00be3e6df40c20a7134e5c6bce779b1a113d35295b39d7925bccd5ad50b45aea
   JWT_EXPIRES_IN=1d
   DEMO_USER_PASSWORD=Demo@123
   ```

4. Create the tables:

   ```powershell
   npm run db:schema
   ```

5. Add sample data

   ```powershell
   npm run db:seed
   ```

   The employee, manager, and HR demo accounts all use the password you set in `DEMO_USER_PASSWORD`:
   - `aarav.employee@gmail.com`
   - `neha.manager@gmail.com`
   - `riya.hr@gmail.com`

6. Start the server:

   ```powershell
   npm run dev
   ```

   It runs at `http://localhost:3000`.

## Trying the API in Postman

I have also added a Postman collection named Machine Test.postman_collection.json in the project folder.

To import it:
In Postman, choose **Import** and select that file.

The collection has saved tokens and example database ids replace them with your own requests.

API testing flow

1. Log in.
2. Get appraisal cycles and copy an active cycle's `id`.
3. Add a goal as the employee.
4. Get the goal and use its ID to approve or reject it as the employee's manager.
5. Submit the employee's self-evaluation, then the manager's evaluation.
6. Check pending increments and finalize one as HR.

For all APIs except login, you need to pass the authentication token in the request headers.

## Compensation and Increment Calculation

The compensation and increment calculation follows the same formula used in the frontend. I have kept the calculation logic in src/utils/compensation.js.

API ENDPOINTs

| Method  | Endpoint                            | What it does                              |
| ------- | ----------------------------------- | ----------------------------------------- |
| `POST`  | `/api/auth/login`                   | Sign in and get a token                   |
| `GET`   | `/api/appraisal-cycles`             | Get appraisal cycles                      |
| `GET`   | `/api/goals`                        | Get goals                                 |
| `POST`  | `/api/goals`                        | Add a goal                                |
| `PATCH` | `/api/goals/review`                 | Approve or reject a goal                  |
| `POST`  | `/api/evaluates/self-evaluation`    | Submit an employee self-evaluation        |
| `POST`  | `/api/evaluates/manager-evaluation` | Submit a manager evaluation               |
| `GET`   | `/api/increment/pending`            | Get pending compensation decisions        |
| `PATCH` | `/api/increment/finalize`           | Approve or reject a compensation decision |
