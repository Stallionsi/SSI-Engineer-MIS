# 🧠 MIS System – Technical Design Document

## 📌 Overview

This system is a web-based MIS (Management Information System) built using the MERN stack to replace Excel-based workflows. It centralizes candidate/engineer data and enables efficient management, search, and role-based access.

---

## 🎯 Objectives

* Eliminate dependency on Excel after initial import
* Provide a centralized, consistent data source
* Enable fast filtering and search
* Implement role-based access control
* Ensure scalable and maintainable architecture

---

## 🏗️ System Architecture

### Frontend

* React (Vite)
* Tailwind CSS
* Component-based architecture
* API integration via Axios

### Backend

* Node.js + Express
* RESTful API design
* JWT-based authentication
* Middleware-based architecture

### Database

* MongoDB (Mongoose ODM)
* NoSQL document-based storage
* Indexed fields for performance

---

## 🗄️ Data Models

### Users

* _id
* username
* email (unique)
* password (hashed)
* role (admin | viewer)
* createdAt

---

### Candidates

* _id
* name
* email (unique)
* phone
* technology (ObjectId → Technologies)
* partner (ObjectId → Partners)
* experience
* status
* createdAt

---

### Technologies

* _id
* name
* category

---

### Partners

* _id
* name
* location
* contact

---

## 🔗 Relationships

* Candidate → Technology (Many-to-One)
* Candidate → Partner (Many-to-One)

---

## 🔐 Authentication & Authorization

### Authentication

* JWT-based login
* Password hashing using bcrypt

### Authorization

* Admin:

  * Full CRUD access
* Viewer:

  * Read-only access

---

## 📥 Excel Import Workflow

1. User uploads Excel file
2. Backend parses file using `xlsx`
3. Data is converted to JSON
4. Fields are mapped to schema
5. Duplicate entries removed (based on email)
6. Bulk insert into MongoDB
7. Excel is no longer required post-import

---

## 🔍 Core Features

### Candidate Management

* Create, update, delete candidates
* View candidate list in table format

### Search & Filters

* Filter by:

  * Technology
  * Experience
  * Partner

### Dynamic Dropdowns

* Technologies and Partners fetched from DB

---

## 🎨 UI/UX Design

* Clean admin dashboard layout
* Responsive design
* Table + filters layout
* Modal forms for CRUD
* Loading and error states

---

## 🔌 API Design

### Auth

* POST /api/auth/register
* POST /api/auth/login

### Candidates

* GET /api/candidates
* POST /api/candidates
* PUT /api/candidates/:id
* DELETE /api/candidates/:id

### Technologies

* CRUD APIs

### Partners

* CRUD APIs

### Excel Import

* POST /api/upload

---

## ⚡ Performance Optimizations

* Index on email, technology, partner
* Pagination for large datasets

---

## 🧾 Audit Logs (Future Scope)

* Track create/update/delete actions
* Store userId, action, timestamp

---

## 🚀 Deployment Strategy

* Frontend → Vercel / Netlify
* Backend → Render / Railway
* Database → MongoDB Atlas

---

## 🧠 Key Design Decisions

* MongoDB for flexibility and scalability
* Single source of truth (DB instead of Excel)
* Modular backend structure
* Role-based access for security

---
