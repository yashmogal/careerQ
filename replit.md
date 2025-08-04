# CareerQ - AI-Powered Career Intelligence Platform

## Overview

CareerQ is an internal career exploration platform powered by LangChain and AI technologies. The application enables employees to upload and query job role documents using natural language, providing semantic search and contextual Q&A capabilities. The system features role-based authentication with three distinct user types: Employees (exploring career paths), HR Managers (managing job role documents), and Admins (system oversight and analytics).

The platform combines document processing, vector search, and conversational AI to help employees discover internal mobility opportunities, understand role requirements, and receive personalized career guidance. Future extensions include PersonaPath for personalized mentorship and skill gap analysis.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The frontend is built using React with TypeScript and leverages modern UI patterns:
- **React + Vite**: Modern build tooling for fast development and optimized production builds
- **Tailwind CSS + shadcn/ui**: Component-based styling system with pre-built accessible components
- **TanStack Query**: Server state management for API calls and caching
- **Wouter**: Lightweight client-side routing
- **Role-based routing**: Dynamic dashboard redirection based on user permissions

### Backend Architecture
The backend follows a REST API pattern with modular service architecture:
- **Express.js**: Web framework for handling HTTP requests
- **TypeScript**: Type safety across the entire backend
- **Layered Architecture**: 
  - Routes layer for API endpoints
  - Service layer for business logic (auth, langchain, vector store)
  - Storage layer for data access abstraction
- **Authentication**: Token-based authentication with role-based access control

### Data Storage Solutions
The application uses SQLite as the primary database with Drizzle ORM:
- **SQLite + Drizzle ORM**: Lightweight database solution with type-safe queries
- **Database Schema**: Users, documents, embeddings, queries, skill gaps, and mentors tables
- **Vector Storage**: Embeddings stored as JSON strings for semantic search capabilities
- **File Upload**: Multer middleware for handling document uploads (PDF, DOCX, TXT)

### AI and LangChain Integration
The system integrates AI capabilities for intelligent document processing:
- **LangChain Service**: Text chunking, embedding generation, and response generation
- **Vector Store**: Custom implementation for similarity search using cosine similarity
- **OpenRouter + Qwen**: LLM provider for generating contextual responses
- **Document Processing**: Automatic extraction of metadata (title, department, level) from uploaded documents

### Authentication and Authorization
Role-based security system with three permission levels:
- **Token-based Authentication**: Simple base64 token system for user identification
- **Role-based Access Control**: Employee, HR, and Admin roles with different permissions
- **Protected Routes**: Frontend and backend route protection based on user roles
- **Session Management**: Token and user data stored in localStorage

## External Dependencies

### Core Framework Dependencies
- **React Ecosystem**: React 18+ with TypeScript support
- **UI Components**: Radix UI primitives via shadcn/ui for accessible components
- **Styling**: Tailwind CSS for utility-first styling approach
- **State Management**: TanStack Query for server state and caching

### Backend Services
- **Database**: SQLite via better-sqlite3 with Drizzle ORM for type-safe database operations
- **File Processing**: Multer for multipart form handling and file uploads
- **Vector Operations**: Custom vector similarity search implementation

### AI and Machine Learning
- **OpenRouter**: API gateway for accessing Qwen LLM models
- **Embedding Generation**: Text-embedding-3-small model for document vectorization
- **LangChain Integration**: Document chunking and retrieval-augmented generation (RAG) patterns

### Development and Build Tools
- **Vite**: Frontend build tool with HMR and optimized production builds
- **ESBuild**: Backend bundling for production deployment
- **TypeScript**: Static type checking across frontend and backend
- **Drizzle Kit**: Database schema management and migrations

### Third-party Integrations
- **Replit**: Development environment integration with runtime error overlays
- **PostCSS**: CSS processing pipeline for Tailwind CSS compilation
- **React Hook Form**: Form handling with validation support