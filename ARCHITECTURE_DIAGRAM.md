# English Voice Generation Fix - Architecture Diagram

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (Next.js)                        │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  User Interface                                          │   │
│  │  - Record reference audio                               │   │
│  │  - Enter script text                                    │   │
│  │  - Select durati