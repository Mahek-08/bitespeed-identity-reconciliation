# 🧠 Bitespeed Backend Task: Identity Reconciliation

## 📌 Problem Overview

FluxKart collects customer contact details using Bitespeed.

Customers may place orders using different email addresses or phone numbers.  
The goal of this service is to **identify and link related contacts** and return a consolidated contact response.

---

## 🚀 Tech Stack

- Node.js
- Express
- TypeScript
- PostgreSQL
- Prisma ORM

---

## 🗄 Database Schema

### Contact Table

| Field | Type | Description |
|-------|------|-------------|
| id | Int | Primary Key |
| phoneNumber | String? | Nullable |
| email | String? | Nullable |
| linkedId | Int? | References primary contact |
| linkPrecedence | "primary" \| "secondary" | Contact type |
| createdAt | DateTime | Creation timestamp |
| updatedAt | DateTime | Update timestamp |
| deletedAt | DateTime? | Soft delete field |

---

## 🔁 Identity Reconciliation Logic

1. If no matching contact exists → create new **primary contact**
2. If matching contacts exist:
   - Identify the **oldest primary contact**
   - Convert other primaries to secondary (if needed)
   - Create a secondary contact if new information is introduced
3. Return consolidated contact response

---

## 📡 API Endpoint

### POST `/identify`

### Request Body (JSON)

```json
{
  "email": "example@test.com",
  "phoneNumber": "123456"
}
