# NestUp - Work Management System

A full-stack work management system with dependency tracking, built with Node.js/Express backend and React frontend.

## Features

- **Authentication**: JWT-based login with role-based access (Admin/Member)
- **Work Items**: Create, assign, track progress, and manage work items
- **Dependencies**: Define full (100%) or partial (threshold%) dependencies between work items
- **Auto-unblock**: When a predecessor's progress meets the threshold, successor items automatically unblock
- **Cycle Detection**: DFS-based circular dependency detection prevents invalid dependency graphs
- **Process Flow**: Interactive ReactFlow diagram visualizing the dependency graph
- **Member Dashboard**: Personal view with progress update controls and downstream impact tracking
- **Admin Dashboard**: Full overview with member workload, bottleneck analysis, and process flow

## Quick Start

### Backend

```bash
cd backend
npm install
npm run dev
```

Runs on http://localhost:5000

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on http://localhost:3000

## Demo Credentials

| Role   | Username | Password  |
|--------|----------|-----------|
| Admin  | admin    | admin123  |
| Member | alice    | alice123  |
| Member | bob      | bob123    |

## Project Structure

```
backend/
  src/
    index.js          - Express server entry point
    db.js             - SQLite database setup and seeding
    middleware/
      auth.js         - JWT authentication middleware
    routes/
      auth.js         - Login endpoint
      users.js        - User CRUD
      workItems.js    - Work item CRUD with cascade logic
      dependencies.js - Dependency management with cycle detection
    utils/
      graph.js        - DFS cycle detection + cascade unblock

frontend/
  src/
    App.jsx           - Router setup with protected routes
    contexts/
      AuthContext.jsx - Auth state management
    api/
      index.js        - Axios API client
    components/
      Navbar.jsx      - Navigation bar
      ProcessFlow.jsx - ReactFlow dependency visualization
      WorkItemCard.jsx - Reusable work item card
    pages/
      Login.jsx           - Login page
      AdminDashboard.jsx  - Admin overview
      MemberDashboard.jsx - Member personal dashboard
      WorkItems.jsx       - Work item management (admin)
      Users.jsx           - User management (admin)
      Dependencies.jsx    - Dependency management (admin)
```

## Key Implementation Details

### Dependency Types
- **Full**: Successor unblocks only when predecessor reaches 100%
- **Partial**: Successor unblocks when predecessor reaches the defined threshold (e.g., 80%)

### Auto-unblock Cascade
When a work item's progress is updated, the system automatically checks all outgoing dependencies. If a successor was blocked and now all its prerequisites are met, it changes to 'in-progress'. This cascades recursively.

### Cycle Detection
Before creating any new dependency A → B, the system performs a DFS from B to check if A is reachable. If it is, the dependency would create a cycle and is rejected with a clear error message.
