# Bugbase

## Overview

Bugbase is a web application for software teams to manage bugs, work together to debug and resolve software issues.

A single environment for managing one or more projects, reporting and managing bugs and working together to resolve those bugs. Features include identification of duplicate bugs, analysis of stack traces and multi-user editing.

Bugbase is an integrated application built with the MERN stack for managing projects, reporting bugs and working collaboratively to resolve them.

## Live Demo

[Visit Bugbase](https://bugbase-iota.vercel.app)

## GitHub Repository

[View Source Code](https://github.com/somethingsomething8634-prog/bugbase)

## Screenshots

### Authentication

![Login](screenshots/login.png)

![Register](screenshots/register.png)

### Dashboard

![Dashboard](screenshots/dashboard.png)

### Projects

![Projects](screenshots/projects.png)

### Browse Bugs

![Browse Bugs](screenshots/browse-bugs.png)

### Project Workspace

![Project Workspace](screenshots/project-workspace-1.png)

![Project Workspace Details](screenshots/project-workspace-2.png)

### Smart Duplicate Detection

![Duplicate Detection](screenshots/duplicate-detection.png)

### Real-Time Collaboration

![Real-Time Collaboration](screenshots/real-time-collaboration.png)

### Stack Trace Analyzer

![Stack Trace Analyzer](screenshots/stack-trace-analyzer.png)

### Concurrent Editing Protection

![Concurrent Editing](screenshots/concurrent-editing.png)

## Key Features

### Authentication and User Management

- Users can create accounts and log in.
- Passwords of users are securely hashed.
- Authentication is handled with JWTs stored in HTTP-only cookies.
- Routes are protected with access controlled based on user roles.

### Project and Team Management

- Users can create, edit and delete projects.
- They can add and manage project members.
- Role-based permissions.
- Invitations can be sent to join projects.

### Bug Tracking

- Bug reports can be created, viewed, updated and deleted.
- Each bug or issue can be assigned to team members.
- Bug status, priority, and severity can be managed.
- Due dates can be assigned to bugs and bug reports can also be searched or filtered.
- Lifecycle of a bug can be followed from Open, Investigating, In Progress, Fixed, Verifying and finally Resolved.

### Debugging Workspace

- Dedicated workspace for each bug.
- Steps to reproduce and comparison between expected and actual behavior.
- Environment details and error logs for bug reports.
- Investigation and resolution notes for bug reports.
- Image attachments for bug reports.

### Smart Duplicate Bug Detection

- Find other possibly related bugs in the project while creating one.
- It is done by preprocessing the text using TF-IDF and compute cosine similarity.
- Shows up to three similar bug reports along with their similarity.
- Allows linking duplicate bug reports to a bug.
- Shows duplicate bug reports linked from a bug.

### Real-Time Collaboration

- Live bug updates shown to users using Socket.IO.
- Real-time comments and activity updates are also present.
- Online presence of users viewing a bug is shown to other users.
- Investigation indicators for members currently investigating the bug.
- Protecting concurrent editing through version based conflict detection.

### Notifications

- Notifications are shown to users for relevant activities.
- Notification history can be viewed and user can mark them as 'read'.

### Dashboard and Analytics

- Dashboard shows overview of all projects and bugs.
- Bug and project statistics are also shown.
- Status and priority insights are given to user.
- Project and bug analytics represented in an understandable manner.

### File Attachments

- Image attachments related to bugs can be uploaded, viewed and deleted.
- Involves the use of Cloudinary.

### Stack Trace Analyzer

- Feature to analyze error messages and stack traces.
- Common error types and categories can be identified.
- Parse out filenames and line numbers if present.
- Find historically similar bug reports.
- Provide possible causes and debugging suggestions.

## Tech Stack

**Frontend**

- React.js
- Vite
- Tailwind CSS
- React Router DOM
- Axios
- Socket.IO Client
- React Icons

**Backend**

- Node.js
- Express.js
- MongoDB
- Mongoose
- Socket.IO
- JWT
- bcrypt
- Multer

**Cloud and Storage**

- MongoDB Atlas
- Cloudinary

**Algorithms and Techniques**

- TF-IDF
- Cosine Similarity
- Optimistic Concurrency Control

**Deployment and Version Control**

- Vercel
- Render
- Git and GitHub

## Application Architecture

- **Frontend:** The React frontend displays the UI and makes calls to the REST API.
- **Backend:** The Express backend implements the REST API, manages authentication or authorization, contains business logic and interacts with the database.
- **Database:** MongoDB Atlas stores application data.
- **File Storage:** Bug image attachments are stored in Cloudinary.
- **Real-time Interaction:** Socket.IO allows the development of real-time features and user interaction.

## Future Improvements

- **GitHub Integration:** Integrate GitHub by connecting repositories, associating code commits and pull requests with bugs and listening to repository events via webhooks.
- Improved Analytics: Boost analytics on projects with further breakdowns and reporting features.
- **Scalability Improvements:** Further optimize application performance and database operations as the platform grows.