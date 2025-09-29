# Overview

This is a React-based voting/polling system built with a full-stack TypeScript architecture. The application enables secure ballot creation and voting for apartment/parking space owners, featuring an admin interface for poll management and a public voting interface. The system uses PostgreSQL for data persistence and includes comprehensive authentication and authorization mechanisms.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent UI design
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation for type-safe form handling
- **UI Components**: Radix UI primitives wrapped in custom components for accessibility

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Authentication**: Passport.js with local strategy using session-based authentication
- **Session Storage**: PostgreSQL-based session store using connect-pg-simple
- **Password Security**: Scrypt algorithm for password hashing with salt

## Database Schema Design
The system uses a relational database structure with the following core entities:
- **Users**: Admin accounts with role-based access control
- **Polls**: Voting sessions with configurable start/end times and access controls
- **Poll Options**: Individual choices within polls, supporting ordering and nullifying options
- **Ballots**: Individual voter submissions linked to parking spaces
- **Ballot Choices**: Specific selections made by voters

## Authentication & Authorization
- **Session Management**: Server-side sessions stored in PostgreSQL
- **Role-Based Access**: Admin and user roles with protected routes
- **Password Security**: Cryptographically secure password hashing using Node.js crypto module
- **CSRF Protection**: Session-based authentication provides natural CSRF protection
- **Admin Access**: Default admin credentials are username: `admin` and password: `admin123`

## API Design
- **RESTful Architecture**: Clear separation between public voting endpoints and admin management endpoints
- **Request Validation**: Zod schemas for runtime type checking and validation
- **Error Handling**: Centralized error handling with structured responses
- **Middleware**: Custom logging middleware for API request tracking

## Development & Build System
- **Build Tool**: Vite for fast development and optimized production builds
- **Database Migrations**: Drizzle Kit for schema management and migrations
- **Type Safety**: Shared TypeScript schemas between client and server
- **Hot Reload**: Development server with HMR for rapid iteration

# External Dependencies

## Database Services
- **Neon Database**: Serverless PostgreSQL hosting with WebSocket support for real-time connections
- **Connection Pooling**: Built-in connection management for scalable database access

## UI & Design System
- **shadcn/ui**: Pre-built accessible components based on Radix UI primitives
- **Tailwind CSS**: Utility-first CSS framework for responsive design
- **Radix UI**: Headless UI components for accessibility and keyboard navigation
- **Lucide React**: Consistent icon library for the user interface

## Development Tools
- **Replit Integration**: Specialized Vite plugins for Replit development environment
- **Error Overlay**: Runtime error modal for development debugging
- **TypeScript**: Full-stack type safety with strict configuration

## Form & Validation
- **React Hook Form**: Performant forms with minimal re-renders
- **Zod**: Runtime type validation and schema definition
- **Phone Validation**: Custom Russian mobile phone number validation

## Drag & Drop
- **@hello-pangea/dnd**: Accessible drag-and-drop functionality for poll option reordering

# Recent Changes

- **Added Poll Deletion Functionality**: Implemented complete poll deletion system in admin interface
  - Added DELETE API endpoint `/api/admin/polls/:id` with cascading deletion
  - Added delete button (trash icon) in both mobile and desktop admin poll lists
  - Created confirmation dialog with detailed warning about data deletion
  - Implemented proper error handling and success notifications
  - All related data (options, ballots, choices) are automatically removed via database constraints