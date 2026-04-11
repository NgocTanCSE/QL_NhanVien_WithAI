# API Layer (BFF)

This app is reserved for the HTTP/API boundary.

Responsibilities:
- Controllers, DTOs, validation, authentication/authorization guards.
- Request/response mapping and API contracts.
- Calling backend-core use cases through interfaces.

Non-responsibilities:
- Direct domain business logic.
- UI rendering concerns.
